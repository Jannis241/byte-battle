class Solution:
    def tripRoute(self, tickets: List[List[str]]) -> List[str]:
        tickets = sorted(tickets)
        used = [False] * len(tickets)
        route = ["HUB"]

        def go():
            if len(route) == len(tickets) + 1:
                return True
            tried = set()
            for i, (a, b) in enumerate(tickets):
                if not used[i] and a == route[-1] and b not in tried:
                    tried.add(b)
                    used[i] = True
                    route.append(b)
                    if go():
                        return True
                    used[i] = False
                    route.pop()
            return False

        go()
        return route
