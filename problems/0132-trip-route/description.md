`tickets[i] = [from, to]` is a one-way plane ticket. All tickets belong to one traveller, who starts at the airport `"HUB"` and wants to use **every ticket exactly once**.

Return the travel route as the list of airports visited, starting with `"HUB"`. If several routes use all tickets, return the one that is **alphabetically smallest** when compared airport by airport. At least one route that uses all tickets exists.

**Constraints:**

- `1 <= tickets.length <= 10⁴`
- Every airport code consists of 3 uppercase English letters.
- `from != to`; the same ticket may appear several times.
