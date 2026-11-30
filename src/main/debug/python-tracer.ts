/**
 * The Python debugger: a small script that runs the normal test harness under
 * sys.settrace and talks to Byte Battle over a local socket (JSON lines).
 * It needs nothing besides Python itself (3.9 or newer).
 *
 * Byte Battle → script:  {"cmd": "breakpoints", "lines": [...]}
 *                        {"cmd": "continue" | "next" | "stepIn" | "stepOut"}
 *                        {"cmd": "variables", "id": n, "ref": r}
 * script → Byte Battle:  {"event": "stopped", "reason", "text", "frames": [{id, name, line, locals}]}
 *                        {"event": "variables", "id": n, "vars": [{name, value, type, ref}]}
 */

export const PYTHON_TRACER = String.raw`# Byte Battle debugger for Python solutions. Generated - do not edit.
import json
import os
import queue
import runpy
import socket
import sys
import threading

SOL = 'solution.py'
MAX_CHILDREN = 200
MAX_TEXT = 300

_sock = socket.create_connection(('127.0.0.1', int(os.environ['BB_DEBUG_PORT'])))
_wfile = _sock.makefile('w', encoding='utf-8', newline='\n')
_rfile = _sock.makefile('r', encoding='utf-8', newline='\n')
_send_lock = threading.Lock()
_commands = queue.Queue()
_breakpoints = set(json.loads(os.environ.get('BB_DEBUG_BREAKPOINTS', '[]')))


def _send(msg):
    with _send_lock:
        _wfile.write(json.dumps(msg) + '\n')
        _wfile.flush()


def _reader():
    global _breakpoints
    try:
        for line in _rfile:
            msg = json.loads(line)
            if msg.get('cmd') == 'breakpoints':
                _breakpoints = set(msg['lines'])
            else:
                _commands.put(msg)
    except Exception:
        pass
    _commands.put({'cmd': 'disconnect'})


# started before tracing is switched on, so it is never traced itself
threading.Thread(target=_reader, daemon=True).start()


class _FrameScope:
    def __init__(self, frame):
        self.frame = frame


_refs = {}


def _register(obj):
    ref = len(_refs) + 1
    _refs[ref] = obj
    return ref


def _is_node(v, *fields):
    return all(hasattr(v, f) for f in fields) and hasattr(v, 'val')


def _short(v, depth=0):
    try:
        if _is_node(v, 'next'):
            parts = []
            node = v
            while node is not None and len(parts) < 12:
                parts.append(_short(node.val, depth + 1))
                node = getattr(node, 'next', None)
            return 'ListNode(' + ' -> '.join(parts) + (' -> ...' if node is not None else '') + ')'
        if _is_node(v, 'left', 'right'):
            return 'TreeNode(val=' + _short(v.val, depth + 1) + ')'
        text = repr(v)
    except Exception as e:
        text = '<repr failed: ' + type(e).__name__ + '>'
    return text if len(text) <= MAX_TEXT else text[:MAX_TEXT - 3] + '...'


def _expandable(v):
    if isinstance(v, (list, tuple, set, frozenset, dict)):
        return len(v) > 0
    if isinstance(v, (str, bytes, int, float, bool, complex, type(None))):
        return False
    try:
        return bool(vars(v))
    except TypeError:
        return False


def _entry(name, v):
    return {'name': str(name), 'value': _short(v), 'type': type(v).__name__, 'ref': _register(v) if _expandable(v) else 0}


def _variables(ref):
    obj = _refs.get(ref)
    if obj is None:
        return []
    total = None
    if isinstance(obj, _FrameScope):
        items = [(k, v) for k, v in obj.frame.f_locals.items() if not (k.startswith('__') and k.endswith('__'))]
    elif isinstance(obj, dict):
        total = len(obj)
        items = [(_short(k), v) for k, v in list(obj.items())[:MAX_CHILDREN]]
    elif isinstance(obj, (list, tuple)):
        total = len(obj)
        items = [('[' + str(i) + ']', v) for i, v in enumerate(obj[:MAX_CHILDREN])]
    elif isinstance(obj, (set, frozenset)):
        total = len(obj)
        values = list(obj)[:MAX_CHILDREN]
        try:
            values.sort()
        except TypeError:
            pass
        items = [('[' + str(i) + ']', v) for i, v in enumerate(values)]
    else:
        items = list(vars(obj).items())
    out = [_entry(name, v) for name, v in items]
    if total is not None and total > MAX_CHILDREN:
        out.append({'name': '...', 'value': str(total - MAX_CHILDREN) + ' more', 'type': '', 'ref': 0})
    return out


_mode = 'continue'      # continue | next | stepIn | stepOut
_step_frame = None      # the frame "next" and "stepOut" refer to
_last_exception = None


def _stop(frame, reason, text=None):
    global _mode, _step_frame, _refs
    _refs = {}
    infos = []
    f = frame
    while f is not None and f.f_code.co_filename == SOL:
        name = f.f_code.co_name
        owner = f.f_locals.get('self')
        if owner is not None and name != '<module>':
            name = type(owner).__name__ + '.' + name
        infos.append({'id': len(infos), 'name': name, 'line': f.f_lineno, 'locals': _register(_FrameScope(f))})
        f = f.f_back
    _send({'event': 'stopped', 'reason': reason, 'text': text, 'frames': infos})
    while True:
        msg = _commands.get()
        cmd = msg.get('cmd')
        if cmd == 'variables':
            _send({'event': 'variables', 'id': msg['id'], 'vars': _variables(msg['ref'])})
        elif cmd in ('continue', 'next', 'stepIn', 'stepOut'):
            _mode = cmd
            _step_frame = frame
            return
        elif cmd == 'disconnect':
            os._exit(0)


def _local(frame, event, arg):
    global _mode, _step_frame, _last_exception
    if event == 'line':
        if frame.f_lineno in _breakpoints:
            _stop(frame, 'breakpoint')
        elif _mode == 'stepIn' or (_mode == 'next' and frame is _step_frame):
            _stop(frame, 'step')
    elif event == 'return':
        if frame is _step_frame and _mode in ('next', 'stepOut'):
            # continue in the caller (if it is part of the solution)
            caller = frame.f_back
            if caller is not None and caller.f_code.co_filename == SOL:
                _mode, _step_frame = 'next', caller
            else:
                _mode, _step_frame = 'continue', None
    elif event == 'exception':
        exc_type, exc, _ = arg
        if exc is not _last_exception and exc_type not in (StopIteration, GeneratorExit):
            _last_exception = exc
            _stop(frame, 'exception', exc_type.__name__ + ': ' + str(exc))
    return _local


def _trace(frame, event, arg):
    if frame.f_code.co_filename != SOL:
        return None
    return _local(frame, event, arg) if event != 'call' else _local


harness = sys.argv[1]
sys.argv = sys.argv[1:]
threading.settrace(_trace)
runpy.run_path(harness, run_name='__main__')
`;
