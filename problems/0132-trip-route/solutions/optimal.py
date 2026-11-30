class Solution:
    def tripRoute(self, tickets: List[List[str]]) -> List[str]:
        out = defaultdict(list)
        for a, b in sorted(tickets, reverse=True):
            out[a].append(b)  # descending, so pop() returns the smallest destination
        stack, route = ["HUB"], []
        while stack:
            if out[stack[-1]]:
                stack.append(out[stack[-1]].pop())  # keep walking
            else:
                route.append(stack.pop())  # dead end: this airport belongs at the end
        return route[::-1]
