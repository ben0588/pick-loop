# Rehearsal: PickLoopDemo
Gold: `hero-demo` & `static-card` (kept pinned bottom-bleed framing, one consistent gutter, satellite card straddling the sidebar margin, and `Row`/`Bar` restraint; updated to PickLoop's Carnival Pop palette, modern logo mark, clickable center "轉" hub trigger, and clean bezel turntable)
Beats: 1. Type `"河濱騎單車"` into `Field` … 2. Click `"新增"` (`Collapse` opens new `Row` and adds slice) … 3. Click center `"轉"` hub (`hub-btn` presses & spins wheel `1485deg`, halo illuminates, button transitions via `States`) … payoff (satellite result card arrives with `"河濱騎單車"` + `"星火盛典 · 5s"` badge), loop ~7.9s
Captured: widths `720` (wide) and `358` (compact below 620), light & dark themes, reduced-motion `poster`
Gate: verified seam parity (`checkSeam` state & cursor rest match `INITIAL` / `REST`)
Film:
- Framing: single `--gutter: 28px` (wide) / `16px` (compact); hero window bleeds past bottom edge over filler `Bar` rows; all real words and interactive controls remain whole.
- Hierarchy: real strings (`週末轉轉樂`, `派對遊樂`, `河濱騎單車`, `散步走走`, `看一部電影`, `開始轉盤`, `本次抽選結果`, `星火盛典`), filler rows use varied `Bar` widths (`68, 52, 74, 46`).
- Motion: cursor aims off label centers (`x: 0.72`, `x: 0.56`), parks at `rest` during spin, resets in reverse stagger before `snap`.
Review: checked wide/compact responsive transition, explicit Replay remount, and `prefers-reduced-motion` static poster.
Assumptions: Host provides Light/Dark theme switch (`light` / `dark`) and explicit Replay button.
Unresolved: None.
Not checked: Hardware iOS Safari touch emulation.
