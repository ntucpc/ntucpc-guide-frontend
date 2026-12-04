#import "@preview/cetz:0.5.3"

#set page(width: auto, height: auto, margin: .1cm)

#cetz.canvas({
  import cetz.draw: *

  let L = 4
  // 詢問區間 [ql, qr)
  let ql = 1
  let qr = 15
  let inside(a, b) = ql <= a and b <= qr

  for i in range(L + 1) {
    for j in range(calc.pow(2, i)) {
      let x1 = j * calc.pow(2, L - i)
      let x2 = (j + 1) * calc.pow(2, L - i)
      // 詢問區間在這個節點範圍內的部分
      let l = calc.max(x1, ql)
      let r = calc.min(x2, qr)
      let px1 = calc.div-euclid(j, 2) * calc.pow(2, L - i + 1)
      let px2 = px1 + calc.pow(2, L - i + 1)
      let (node-color, color) = if l >= r {
        (gray, none) // 詢問區間和這個節點沒有交集
      } else if i > 0 and inside(px1, px2) {
        (gray, luma(220)) // 上面已經停下來，沒有跑到這個節點
      } else if inside(x1, x2) {
        (rgb("#b6d7a8"), rgb("#6aa84f")) // 在這個節點停下來
      } else {
        (rgb("#f4cccc"), rgb("#e06666")) // 繼續往下送
      }
      rect((x1 + .1, -i - .1), (x2 - .1, -(i+1) + .1), fill: node-color, stroke: none, radius: 0.3)

      if color != none {
        // 只在詢問區間的兩端內縮、加圓角，中間的段落接在一起
        let lpad = if l == ql { .2 } else { 0 }
        let rpad = if r == qr { .2 } else { 0 }
        let radius = (
          west: if l == ql { 0.15 } else { 0 },
          east: if r == qr { 0.15 } else { 0 },
        )
        rect((l + lpad, -i - .3), (r - rpad, -(i+1) + .3), fill: color, stroke: none, radius: radius)
      }
    }
  }
})
