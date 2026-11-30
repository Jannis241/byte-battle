//! bb-run – starts a program with time, memory and output limits and reports
//! what happened as exactly one JSON line on stdout.
//!
//! Usage:
//!   bb-run --time-ms N --mem-mb N --output-kb N --stdout PATH --stderr PATH [--stdin PATH] -- PROGRAM [ARGS...]
//!
//! Report fields:
//!   status      "exited" | "signaled" | "tle" | "mle" | "ole" | "error"
//!   exitCode    exit code (null when killed by a signal)
//!   signal      unix signal number (null otherwise)
//!   wallMs      wall-clock time from spawn to exit
//!   cpuMs       user + system CPU time of the child
//!   peakMemKb   peak resident memory (macOS/Linux: max RSS, Windows: peak working set)
//!   stdoutBytes / stderrBytes  total bytes the child wrote (files are truncated at the limit)

use std::fs::File;
use std::io::{self, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::thread;
use std::time::{Duration, Instant};

struct Config {
    time_ms: u64,
    mem_kb: u64,
    output_bytes: u64,
    stdout: PathBuf,
    stderr: PathBuf,
    /// File given to the program as stdin (default: empty).
    stdin: Option<PathBuf>,
    program: String,
    args: Vec<String>,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum Kill {
    None,
    Time,
    Memory,
    Output,
}

struct Outcome {
    kill: Kill,
    exit_code: Option<i64>,
    signal: Option<i32>,
    wall_ms: f64,
    cpu_ms: f64,
    peak_kb: u64,
}

fn json_str(s: &str) -> String {
    let mut o = String::with_capacity(s.len() + 2);
    o.push('"');
    for c in s.chars() {
        match c {
            '"' => o.push_str("\\\""),
            '\\' => o.push_str("\\\\"),
            '\n' => o.push_str("\\n"),
            '\r' => o.push_str("\\r"),
            '\t' => o.push_str("\\t"),
            c if (c as u32) < 0x20 => o.push_str(&format!("\\u{:04x}", c as u32)),
            c => o.push(c),
        }
    }
    o.push('"');
    o
}

fn fail(msg: &str) -> ! {
    println!("{{\"status\":\"error\",\"message\":{}}}", json_str(msg));
    let _ = io::stdout().flush();
    std::process::exit(2);
}

fn parse_args() -> Result<Config, String> {
    let mut it = std::env::args().skip(1);
    let mut time_ms: Option<u64> = None;
    let mut mem_mb: Option<u64> = None;
    let mut output_kb: Option<u64> = None;
    let mut stdout: Option<PathBuf> = None;
    let mut stderr: Option<PathBuf> = None;
    let mut stdin: Option<PathBuf> = None;
    let mut program: Option<String> = None;
    let mut args: Vec<String> = Vec::new();

    fn num(v: Option<String>, name: &str) -> Result<u64, String> {
        let v = v.ok_or_else(|| format!("missing value for {name}"))?;
        v.parse::<u64>()
            .map_err(|_| format!("invalid number for {name}: {v}"))
    }

    while let Some(a) = it.next() {
        match a.as_str() {
            "--time-ms" => time_ms = Some(num(it.next(), "--time-ms")?),
            "--mem-mb" => mem_mb = Some(num(it.next(), "--mem-mb")?),
            "--output-kb" => output_kb = Some(num(it.next(), "--output-kb")?),
            "--stdout" => stdout = Some(PathBuf::from(it.next().ok_or("missing value for --stdout")?)),
            "--stderr" => stderr = Some(PathBuf::from(it.next().ok_or("missing value for --stderr")?)),
            "--stdin" => stdin = Some(PathBuf::from(it.next().ok_or("missing value for --stdin")?)),
            "--" => {
                program = it.next();
                args = it.collect();
                break;
            }
            other => return Err(format!("unknown argument: {other}")),
        }
    }

    Ok(Config {
        time_ms: time_ms.ok_or("--time-ms is required")?,
        mem_kb: mem_mb.ok_or("--mem-mb is required")? * 1024,
        output_bytes: output_kb.ok_or("--output-kb is required")? * 1024,
        stdout: stdout.ok_or("--stdout is required")?,
        stderr: stderr.ok_or("--stderr is required")?,
        stdin,
        program: program.ok_or("missing program after --")?,
        args,
    })
}

/// Copies a child pipe into a file, keeping at most `limit` bytes.
/// Keeps draining after the limit so the child never blocks on a full pipe
/// before the supervisor kills it. Returns the total number of bytes seen.
fn pump<R: Read + Send + 'static>(
    mut src: R,
    path: &Path,
    limit: u64,
    exceeded: Arc<AtomicBool>,
) -> io::Result<thread::JoinHandle<u64>> {
    let mut file = File::create(path)?;
    Ok(thread::spawn(move || {
        let mut buf = vec![0u8; 64 * 1024];
        let mut total: u64 = 0;
        loop {
            let n = match src.read(&mut buf) {
                Ok(0) => break,
                Ok(n) => n,
                Err(e) if e.kind() == io::ErrorKind::Interrupted => continue,
                Err(_) => break,
            };
            if total < limit {
                let take = std::cmp::min(n as u64, limit - total) as usize;
                let _ = file.write_all(&buf[..take]);
            }
            total += n as u64;
            if total > limit {
                exceeded.store(true, Ordering::SeqCst);
            }
        }
        let _ = file.flush();
        total
    }))
}

/// Polling interval for limit checks: fine-grained at the start, coarser later.
fn poll_interval(elapsed: Duration) -> Duration {
    if elapsed < Duration::from_millis(200) {
        Duration::from_millis(1)
    } else {
        Duration::from_millis(5)
    }
}

fn check_limits(cfg: &Config, elapsed: Duration, rss_kb: Option<u64>, out_exceeded: &AtomicBool) -> Kill {
    if elapsed.as_millis() as u64 > cfg.time_ms {
        Kill::Time
    } else if rss_kb.map_or(false, |r| r > cfg.mem_kb) {
        Kill::Memory
    } else if out_exceeded.load(Ordering::SeqCst) {
        Kill::Output
    } else {
        Kill::None
    }
}

#[cfg(unix)]
mod platform {
    use super::*;
    use std::os::unix::process::CommandExt;
    use std::sync::mpsc;

    pub struct Guard;

    /// Main-thread stack for the child on Linux (macOS sets it with a linker flag instead).
    #[cfg(target_os = "linux")]
    const CHILD_STACK_BYTES: libc::rlim_t = 256 * 1024 * 1024;

    pub fn prepare(cmd: &mut Command) {
        // Own process group, so the whole tree can be killed at once.
        cmd.process_group(0);

        // Linux sizes the main-thread stack from RLIMIT_STACK at exec time (usually
        // 8 MB). Raise it so deep recursion behaves like on macOS and Windows.
        #[cfg(target_os = "linux")]
        unsafe {
            cmd.pre_exec(|| {
                let mut lim: libc::rlimit = std::mem::zeroed();
                if libc::getrlimit(libc::RLIMIT_STACK, &mut lim) == 0 {
                    let want = if lim.rlim_max == libc::RLIM_INFINITY {
                        CHILD_STACK_BYTES
                    } else {
                        CHILD_STACK_BYTES.min(lim.rlim_max)
                    };
                    if lim.rlim_cur != libc::RLIM_INFINITY && lim.rlim_cur < want {
                        lim.rlim_cur = want;
                        libc::setrlimit(libc::RLIMIT_STACK, &lim);
                    }
                }
                Ok(())
            });
        }
    }

    pub fn after_spawn(_child: &Child, _cfg: &Config) -> Guard {
        Guard
    }

    #[cfg(target_os = "macos")]
    fn rss_kb(pid: libc::pid_t) -> Option<u64> {
        let mut info: libc::proc_taskinfo = unsafe { std::mem::zeroed() };
        let size = std::mem::size_of::<libc::proc_taskinfo>() as libc::c_int;
        let r = unsafe {
            libc::proc_pidinfo(
                pid,
                libc::PROC_PIDTASKINFO,
                0,
                &mut info as *mut _ as *mut libc::c_void,
                size,
            )
        };
        if r == size {
            Some(info.pti_resident_size / 1024)
        } else {
            None
        }
    }

    #[cfg(target_os = "linux")]
    fn rss_kb(pid: libc::pid_t) -> Option<u64> {
        let s = std::fs::read_to_string(format!("/proc/{pid}/statm")).ok()?;
        let pages: u64 = s.split_whitespace().nth(1)?.parse().ok()?;
        let page = unsafe { libc::sysconf(libc::_SC_PAGESIZE) } as u64;
        Some(pages * page / 1024)
    }

    #[cfg(not(any(target_os = "macos", target_os = "linux")))]
    fn rss_kb(_pid: libc::pid_t) -> Option<u64> {
        None
    }

    fn max_rss_kb(ru: &libc::rusage) -> u64 {
        let v = ru.ru_maxrss as u64;
        if cfg!(target_os = "macos") {
            v / 1024 // bytes on macOS
        } else {
            v // kilobytes on Linux
        }
    }

    fn tv_ms(tv: &libc::timeval) -> f64 {
        tv.tv_sec as f64 * 1000.0 + tv.tv_usec as f64 / 1000.0
    }

    pub fn supervise(child: &Child, cfg: &Config, out_exceeded: &AtomicBool, start: Instant, _g: Guard) -> Outcome {
        let pid = child.id() as libc::pid_t;

        // A dedicated thread blocks in wait4, so the exit time is exact.
        let (tx, rx) = mpsc::channel::<(libc::c_int, libc::rusage, Instant)>();
        thread::spawn(move || loop {
            let mut status: libc::c_int = 0;
            let mut ru: libc::rusage = unsafe { std::mem::zeroed() };
            let r = unsafe { libc::wait4(pid, &mut status, 0, &mut ru) };
            if r == pid {
                let _ = tx.send((status, ru, Instant::now()));
                return;
            }
            if r < 0 && io::Error::last_os_error().kind() != io::ErrorKind::Interrupted {
                return; // dropping tx signals an error to the supervisor
            }
        });

        let mut kill = Kill::None;
        let (status, ru, end) = loop {
            let elapsed = start.elapsed();
            match rx.recv_timeout(poll_interval(elapsed)) {
                Ok(v) => break v,
                Err(mpsc::RecvTimeoutError::Disconnected) => fail("wait4 failed"),
                Err(mpsc::RecvTimeoutError::Timeout) => {}
            }
            if kill == Kill::None {
                kill = check_limits(cfg, start.elapsed(), rss_kb(pid), out_exceeded);
                if kill != Kill::None {
                    unsafe {
                        libc::kill(-pid, libc::SIGKILL);
                        libc::kill(pid, libc::SIGKILL);
                    }
                }
            }
        };

        let (exit_code, signal) = if libc::WIFEXITED(status) {
            (Some(libc::WEXITSTATUS(status) as i64), None)
        } else if libc::WIFSIGNALED(status) {
            (None, Some(libc::WTERMSIG(status)))
        } else {
            (None, None)
        };

        Outcome {
            kill,
            exit_code,
            signal,
            wall_ms: end.duration_since(start).as_secs_f64() * 1000.0,
            cpu_ms: tv_ms(&ru.ru_utime) + tv_ms(&ru.ru_stime),
            peak_kb: max_rss_kb(&ru),
        }
    }
}

#[cfg(windows)]
mod platform {
    use super::*;
    use std::ffi::c_void;
    use std::os::windows::io::AsRawHandle;
    use std::os::windows::process::CommandExt;
    use windows_sys::Win32::Foundation::{CloseHandle, FILETIME, HANDLE, WAIT_OBJECT_0};
    use windows_sys::Win32::System::Diagnostics::Debug::{
        SetErrorMode, SEM_FAILCRITICALERRORS, SEM_NOGPFAULTERRORBOX,
    };
    use windows_sys::Win32::System::JobObjects::{
        AssignProcessToJobObject, CreateJobObjectW, JobObjectExtendedLimitInformation,
        SetInformationJobObject, TerminateJobObject, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
        JOB_OBJECT_LIMIT_DIE_ON_UNHANDLED_EXCEPTION, JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
        JOB_OBJECT_LIMIT_PROCESS_MEMORY,
    };
    use windows_sys::Win32::System::ProcessStatus::{K32GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS};
    use windows_sys::Win32::System::Threading::{
        GetExitCodeProcess, GetProcessTimes, WaitForSingleObject, CREATE_NO_WINDOW, INFINITE,
    };

    pub struct Guard {
        job: HANDLE,
    }

    pub fn prepare(cmd: &mut Command) {
        // No crash dialogs (inherited by the child) and no console window flashing up.
        unsafe {
            SetErrorMode(SEM_FAILCRITICALERRORS | SEM_NOGPFAULTERRORBOX);
        }
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    pub fn after_spawn(child: &Child, cfg: &Config) -> Guard {
        unsafe {
            let job = CreateJobObjectW(std::ptr::null(), std::ptr::null());
            if job.is_null() {
                fail("CreateJobObjectW failed");
            }
            let mut info: JOBOBJECT_EXTENDED_LIMIT_INFORMATION = std::mem::zeroed();
            info.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE
                | JOB_OBJECT_LIMIT_DIE_ON_UNHANDLED_EXCEPTION
                | JOB_OBJECT_LIMIT_PROCESS_MEMORY;
            // Hard commit limit as a safety net; the real limit is enforced on the
            // working set (comparable to RSS on macOS) by polling.
            info.ProcessMemoryLimit = (cfg.mem_kb * 1024 * 4 + (1u64 << 30)) as usize;
            SetInformationJobObject(
                job,
                JobObjectExtendedLimitInformation,
                &info as *const _ as *const c_void,
                std::mem::size_of::<JOBOBJECT_EXTENDED_LIMIT_INFORMATION>() as u32,
            );
            AssignProcessToJobObject(job, child.as_raw_handle() as HANDLE);
            Guard { job }
        }
    }

    fn mem_counters(h: HANDLE) -> Option<PROCESS_MEMORY_COUNTERS> {
        unsafe {
            let mut pmc: PROCESS_MEMORY_COUNTERS = std::mem::zeroed();
            pmc.cb = std::mem::size_of::<PROCESS_MEMORY_COUNTERS>() as u32;
            if K32GetProcessMemoryInfo(h, &mut pmc, pmc.cb) != 0 {
                Some(pmc)
            } else {
                None
            }
        }
    }

    fn ft_ms(ft: &FILETIME) -> f64 {
        let v = ((ft.dwHighDateTime as u64) << 32) | ft.dwLowDateTime as u64;
        v as f64 / 10_000.0 // 100 ns units
    }

    pub fn supervise(child: &Child, cfg: &Config, out_exceeded: &AtomicBool, start: Instant, g: Guard) -> Outcome {
        let h = child.as_raw_handle() as HANDLE;
        let mut kill = Kill::None;
        loop {
            let ms = poll_interval(start.elapsed()).as_millis() as u32;
            if unsafe { WaitForSingleObject(h, ms) } == WAIT_OBJECT_0 {
                break;
            }
            if kill == Kill::None {
                let rss = mem_counters(h).map(|m| m.WorkingSetSize as u64 / 1024);
                kill = check_limits(cfg, start.elapsed(), rss, out_exceeded);
                if kill != Kill::None {
                    unsafe {
                        TerminateJobObject(g.job, 1);
                        WaitForSingleObject(h, INFINITE);
                    }
                    break;
                }
            }
        }
        let wall_ms = start.elapsed().as_secs_f64() * 1000.0;

        let mut code: u32 = 0;
        unsafe {
            GetExitCodeProcess(h, &mut code);
        }
        let peak_kb = mem_counters(h).map_or(0, |m| m.PeakWorkingSetSize as u64 / 1024);
        let mut cpu_ms = 0.0;
        unsafe {
            let mut c: FILETIME = std::mem::zeroed();
            let mut e: FILETIME = std::mem::zeroed();
            let mut k: FILETIME = std::mem::zeroed();
            let mut u: FILETIME = std::mem::zeroed();
            if GetProcessTimes(h, &mut c, &mut e, &mut k, &mut u) != 0 {
                cpu_ms = ft_ms(&k) + ft_ms(&u);
            }
            CloseHandle(g.job);
        }

        Outcome {
            kill,
            exit_code: Some(code as i64),
            signal: None,
            wall_ms,
            cpu_ms,
            peak_kb,
        }
    }
}

fn main() {
    let cfg = match parse_args() {
        Ok(c) => c,
        Err(e) => fail(&e),
    };

    let stdin = match &cfg.stdin {
        Some(p) => match File::open(p) {
            Ok(f) => Stdio::from(f),
            Err(e) => fail(&format!("cannot open {}: {e}", p.display())),
        },
        None => Stdio::null(),
    };
    let mut cmd = Command::new(&cfg.program);
    cmd.args(&cfg.args)
        .stdin(stdin)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    platform::prepare(&mut cmd);

    let start = Instant::now();
    let mut child = match cmd.spawn() {
        Ok(c) => c,
        Err(e) => fail(&format!("could not start {}: {}", cfg.program, e)),
    };
    let guard = platform::after_spawn(&child, &cfg);

    let out_exceeded = Arc::new(AtomicBool::new(false));
    let out_pipe = child.stdout.take().expect("stdout pipe");
    let err_pipe = child.stderr.take().expect("stderr pipe");
    let out_thread = pump(out_pipe, &cfg.stdout, cfg.output_bytes, out_exceeded.clone())
        .unwrap_or_else(|e| fail(&format!("cannot create stdout file: {e}")));
    let err_thread = pump(err_pipe, &cfg.stderr, cfg.output_bytes, out_exceeded.clone())
        .unwrap_or_else(|e| fail(&format!("cannot create stderr file: {e}")));

    let o = platform::supervise(&child, &cfg, &out_exceeded, start, guard);
    let stdout_bytes = out_thread.join().unwrap_or(0);
    let stderr_bytes = err_thread.join().unwrap_or(0);

    let status = match o.kill {
        Kill::Time => "tle",
        Kill::Memory => "mle",
        Kill::Output => "ole",
        Kill::None if o.peak_kb > cfg.mem_kb => "mle",
        Kill::None if stdout_bytes > cfg.output_bytes || stderr_bytes > cfg.output_bytes => "ole",
        Kill::None if o.signal.is_some() => "signaled",
        Kill::None => "exited",
    };
    let opt = |v: Option<i64>| v.map_or("null".to_string(), |x| x.to_string());
    println!(
        "{{\"status\":\"{}\",\"exitCode\":{},\"signal\":{},\"wallMs\":{:.3},\"cpuMs\":{:.3},\"peakMemKb\":{},\"stdoutBytes\":{},\"stderrBytes\":{}}}",
        status,
        opt(o.exit_code),
        opt(o.signal.map(|s| s as i64)),
        o.wall_ms,
        o.cpu_ms,
        o.peak_kb,
        stdout_bytes,
        stderr_bytes
    );
    let _ = io::stdout().flush();
}
