---
'likec4': patch
'@likec4/diagram': patch
---

Embedded views show model diffs

`<likec4-view diff="rfc1" diff-mode="to-be">` applies the model diff `rfc1` to the view and shows the model after it. The modes are `as-is`, `changes` and `to-be`, and `changes` is the default. When the project has diffs, the browser overlay shows the compare panel to pick the diff and the mode. `LikeC4View` and `ReactLikeC4` take the same settings as the `diff` and `diffMode` props. `LikeC4ModelProvider` takes the diffs and their compare views in the `diffs` prop. The components that `likec4 gen react` generates and the `likec4:react` virtual module set this prop themselves.
