## 前言
啊.有個大前提，本篇教學難度較高，適合對數學有較高能力且想要深入理解AI的數學原理與理論者，如果你閱讀本系列不用擔心，跳過本篇教學不會導致之後後續教學跟不上。

拖了超久我才終於打算更新這個教學，畢竟我相信這裡不會有多少人看<sub>破防了</sub>

這篇"會"有一堆嚇死人的數學符號突然砸在你臉上。
本篇我們將來學習AI的數學玩意以及Pytorch這個工具是如何替你完成這堆破東西的。
還有一些Pytorch的小技巧與需要注意的點<sub>如同普通程式一樣不同的實現方法會導致不同的效能與結果</sub>。
我們會一步步來經歷並實作AI的發展。

**你需要先會的東西：** 你至少得要會基礎以上的python能力、Pytorch基礎能力、高中三年級學過微積分或高職數C二年級學過微積分<sub> ~~當然自學也行 不過我推薦大學先修課程owob~~<sub>。

---

## 先別被符號嚇跑：偏微分、梯度與偏微連鎖律

如果看過上一篇，應該記得我們刻意繞開了偏微分，<sub>還說碰了會想死 因為確實會 ~~微積分還在追殺我 嚇哭了~~</sub>；沒看過也沒關係，這一篇的數學我們全部從頭講起。

先把神經網路訓練在做的事濃縮成一句話：模型吃進輸入 $x$，乘上一堆**權重 $w$** 加上**偏置 $b$** 算出預測值 $\hat{y}$，再用一個**損失函數（loss）** $L$ 衡量預測跟正確答案 $y$ 差多少（例如最常見的均方誤差 $\text{MSE} = \frac{1}{N}\sum_{i=1}^{N}(\hat{y}_i - y_i)^2$）。訓練的目標只有一個：**調整權重，把 $L$ 壓到最小。**

只要網路裡有超過一個權重（也就是**幾乎所有真實的網路**），你就繞不開這幾個東西：偏微分 $\partial$、梯度 $\nabla$、偏微分連鎖律，還有雅可比矩陣 $J$。<sub>"會"有一堆數學符號突然砸在你臉上</sub>

好消息是：它們看起來很唬人，但背後用到的工具全都沒超出高中微積分跟向量內積。

### 偏微分 $\frac{\partial f}{\partial w}$：把其他人凍住

你高中學過單變數微分 $\frac{df}{dx}$：輸入 $x$ 動一點點，輸出 $f(x)$ 跟著動幾倍。

但一顆神經元的輸出同時取決於好幾個變數：

$$
z = w_1 x_1 + w_2 x_2 + b
$$

這時候不能問「$z$ 的斜率是多少」，因為你還沒講**是對誰的斜率**。

**偏微分（partial derivative）** 寫成 $\frac{\partial z}{\partial w_1}$，規則蠢到只有一句話：

> **把其他所有變數全部當成常數凍住，只對你想問的那一個微分。**  

> 即:忽略對其他變數的存在只對偏微的變數微分，而其他的變數則視同常數直接計算，其他的規則基本與單變數微積分相同。

直接對上面那條式子各微一次：

- 對 $w_1$ 偏微（把 $x_1, w_2, x_2, b$ 全當常數）：$\frac{\partial z}{\partial w_1} = x_1$
- 對 $w_2$ 偏微（把 $w_1, x_1, x_2, b$ 全當常數）：$\frac{\partial z}{\partial w_2} = x_2$
- 對 $b$ 偏微：$\frac{\partial z}{\partial b} = 1$

就這樣。那個捲捲的 $\partial$ 只是在提醒你「這個函數吃超過一個變數，我現在只動其中一個」，跟一般的 $d$ 在計算規則上**完全一樣**。

### 梯度 $\nabla L$：為什麼往反方向走下降最快？

現在問題來了：如果 loss 同時取決於兩個權重 $L(w_1, w_2)$，你算出兩個偏微分 $\frac{\partial L}{\partial w_1}$ 跟 $\frac{\partial L}{\partial w_2}$ 之後，**下一步到底該往哪個方向調權重，loss 才會掉得最快？**

我們先從你熟的**單變數**開始暖身：
- 如果 $L(w)$ 只有一個變數，在某一點算出斜率 $L'(w) = +4 > 0$，代表往右走（$w$ 變大）會上坡，所以想下坡就要**往反方向（減掉正數）**走。

現在把場景升級成**兩個變數** $L(w_1, w_2)$。你可以把它想成一座山，$(w_1, w_2)$ 是你腳下的經緯度，高度就是 $L$。

假設你從目前的位置，往任意方向跨出超小的一步 $\Delta w = (\Delta w_1, \Delta w_2)$。你的高度大約會改變多少？
- 沿 $w_1$ 方向走 $\Delta w_1$，高度改變約 $\frac{\partial L}{\partial w_1}\Delta w_1$
- 沿 $w_2$ 方向走 $\Delta w_2$，高度改變約 $\frac{\partial L}{\partial w_2}\Delta w_2$

兩邊加起來，總高度變化就是：

$$
\Delta L \approx \frac{\partial L}{\partial w_1}\Delta w_1 + \frac{\partial L}{\partial w_2}\Delta w_2
$$

盯著右邊那串「兩兩相乘再相加」看三秒。**這不就是高中學過的向量內積嗎！**

如果我們把所有偏微分排成一個向量，叫它**梯度（gradient）**，符號寫成 $\nabla_w L$<sub>（那個倒三角形唸作 nabla，或是直接唸 grad）</sub>：

$$
\nabla_w L = \left(\,\frac{\partial L}{\partial w_1},\ \frac{\partial L}{\partial w_2}\,\right)
$$

那上面那條高度變化式子，可以直接改寫成兩個向量的內積，再套用高中的內積公式 $\vec{a}\cdot\vec{b} = \|\vec{a}\|\,\|\vec{b}\|\,\cos\theta$：

$$
\Delta L \approx \nabla_w L \cdot \Delta w = \|\nabla_w L\|\,\|\Delta w\|\,\cos\theta
$$

這裡 $\theta$ 是「你跨出去的方向 $\Delta w$」跟「梯度向量 $\nabla_w L$」之間的夾角！

假設你這一步的步長 $\|\Delta w\|$ 固定（例如都只走 `0.01`），$\|\nabla_w L\|$ 在這一點也是固定的，那麼高度變化 $\Delta L$ **完全只看 $\cos\theta$**：

| 你選的方向 | 夾角 $\theta$ | $\cos\theta$ | 高度變化 $\Delta L$ | 意思 |
|:---|:---:|:---:|:---|:---|
| 順著梯度 $+\nabla_w L$ | $0^\circ$ | $+1$（最大） | $+\|\nabla_w L\|\,\|\Delta w\|$ | **爬坡最快** |
| 垂直梯度 | $90^\circ$ | $0$ | $0$ | **幾乎平著走（等高線方向）** |
| 反著梯度 $-\nabla_w L$ | $180^\circ$ | $-1$（最小） | $-\|\nabla_w L\|\,\|\Delta w\|$ | **下坡最快！** |

這就是「梯度指向函數上升最快方向」的真正原因，不是背出來的結論，是高中向量內積直接推給你的。

推廣到 $n$ 個權重 $w = (w_1, w_2, \dots, w_n)$ 也完全一樣，把每一個偏微分打包起來就是梯度：

$$
\nabla_w L = \left[\,\frac{\partial L}{\partial w_1},\ \frac{\partial L}{\partial w_2},\ \dots,\ \frac{\partial L}{\partial w_n}\,\right]
$$

**梯度的形狀永遠跟原本的參數一模一樣。** 權重是 2×3 矩陣，它的梯度就是 2×3 矩陣；偏置是長度 3 的向量，它的梯度就是長度 3 的向量。

拿一個簡單的二維碗狀函數 $L(w_1, w_2) = w_1^2 + 3w_2^2$ 實際算一次。站在點 $(2, 1)$ 上：
- $L(2, 1) = 2^2 + 3(1)^2 = 7$
- $\frac{\partial L}{\partial w_1} = 2w_1 = 4$，$\frac{\partial L}{\partial w_2} = 6w_2 = 6$
- 所以梯度 $\nabla_w L = (4, 6)$，長度是 $\sqrt{4^2 + 6^2} = \sqrt{52} \approx 7.211$

我們從 $(2, 1)$ 往四個不同方向各跨出一小步 `eps = 0.01`，看 $\Delta L$ 怎麼變：

```python
import torch

def L_fn(w):
    return w[0]**2 + 3.0 * w[1]**2

w = torch.tensor([2.0, 1.0], requires_grad=True)
loss0 = L_fn(w)
loss0.backward()
g = w.grad.detach()
print(f"起點 w={w.detach().tolist()}, L={loss0.item():.4f}, 梯度 grad={g.tolist()}")

eps = 0.01
dirs = [
    ("順著梯度 +grad", g),
    ("只沿 w1 方向  ", torch.tensor([1.0, 0.0])),
    ("垂直梯度      ", torch.tensor([-g[1].item(), g[0].item()])),
    ("反著梯度 -grad", -g),
]
for name, d in dirs:
    unit_d = d / d.norm()             # 轉成單位向量，保證每一步長度都是 0.01
    w_new = w.detach() + eps * unit_d
    delta = L_fn(w_new).item() - loss0.item()
    print(f"{name} -> ΔL = {delta:+.6f}")
```

```
起點 w=[2.0, 1.0], L=7.0000, 梯度 grad=[4.0, 6.0]
順著梯度 +grad -> ΔL = +0.072350
只沿 w1 方向   -> ΔL = +0.040100
垂直梯度       -> ΔL = +0.000162
反著梯度 -grad -> ΔL = -0.071873
```

驗算一下剛剛的公式：$\|\nabla L\| \cdot \text{eps} \approx 7.211 \times 0.01 = 0.07211$。順著梯度漲 `+0.0723`、垂直梯度幾乎是 `0`、反著梯度掉 `-0.0719`，跟理論一模一樣。

既然反著梯度下坡最快，我們每次更新權重就往 $-\nabla_w L$ 的方向跨一小步，這就是**梯度下降（Gradient Descent）**：

$$
w \leftarrow w - \eta\,\nabla_w L
$$

其中 $\eta$（唸作 eta）叫做**學習率（learning rate）**，負責控制每一步要跨多大（太小走太慢，太大會直接跨過谷底爆走）。

### 偏微連鎖律：單線一路乘，分岔加起來

剛剛的例子只有一層式子，手微一下就出來了。但神經網路是一層接一層的合成函數，例如：

$$
x \;\xrightarrow{\;\times w + b\;}\; z \;\xrightarrow{\;\text{算 loss}\;}\; L
$$

你高中學過合成函數的**連鎖律（Chain Rule）**：如果 $x$ 動一點點會讓 $z$ 動 $\frac{\partial z}{\partial x}$ 倍，而 $z$ 動一點點會讓 $L$ 動 $\frac{\partial L}{\partial z}$ 倍，那 $x$ 動一點點總共會讓 $L$ 動幾倍？**把兩段倍率乘起來**：

$$
\frac{\partial L}{\partial x} = \frac{\partial L}{\partial z} \cdot \frac{\partial z}{\partial x}
$$

如果中間接了十層，就一路把十段倍率全部乘起來。

但神經網路裡還有第二種情況：**同一個變數同時被送進好幾個地方**（例如一個輸入 $x$ 同時連到下一層的 32 顆神經元，或是殘差網路裡的捷徑分支）。

假設 $x$ 同時影響了 $a$ 和 $b$，最後再一起匯合進 $L$。那 $x$ 動一點點對 $L$ 造成的總影響，就是**兩條路各自造成的影響加起來**：

$$
\frac{\partial L}{\partial x} = \frac{\partial L}{\partial a}\frac{\partial a}{\partial x} + \frac{\partial L}{\partial b}\frac{\partial b}{\partial x}
$$

把算式畫成節點跟箭頭，這就是深度學習裡天天掛在嘴邊的**計算圖（Computational Graph）**：

```mermaid
flowchart LR
    x["x = 2"] -->|"× 3"| a["a = 6"]
    x -->|"平方"| b["b = 4"]
    a -->|"+"| L["L = 10"]
    b -->|"+"| L
```

手算一下 $x = 2$ 時的斜率：
- 上路：$a = 3x \implies \frac{\partial a}{\partial x} = 3$
- 下路：$b = x^2 \implies \frac{\partial b}{\partial x} = 2x = 4$
- 兩路都直接加進 $L = a + b$，所以 $\frac{\partial L}{\partial a} = 1,\ \frac{\partial L}{\partial b} = 1$
- 合起來：$\frac{\partial L}{\partial x} = 1 \cdot 3 + 1 \cdot 4 = 7$

**算給你看**：

```python
import torch

x = torch.tensor(2.0, requires_grad=True)
a = x * 3.0        # da/dx = 3
b = x ** 2         # db/dx = 2x = 4
L = a + b          # dL/da = 1, dL/db = 1 -> dL/dx = 3 + 4 = 7
L.backward()

print("L =", L.item())
print("x.grad =", x.grad.item())
```

```
L = 10.0
x.grad = 7.0
```

先記住這個原則：**單線一路乘，分岔加起來。**
整個反向傳播的數學核心，拆到最底層就這八個字。後面講 PyTorch 為什麼預設會「累加」梯度，也跟這個規則直接相關。

---

## 雅可比矩陣（Jacobian）：當輸入跟輸出都是向量

剛剛我們已經看過兩種微分的長相了：
- **1 個輸入 → 1 個輸出**：導數 $f'(x)$（1 個數字）
- **$n$ 個輸入 → 1 個輸出**（例如很多權重算出一個純量 loss $L$）：梯度 $\nabla L$（$n$ 個數字排成一個向量）

那如果某一層神經網路吃進 **$n$ 個輸入**，吐出 **$m$ 個輸出**呢？（這才是神經網路每一層的常態：上一層 64 顆神經元，吐給下一層 32 顆神經元！）

既然有 $m$ 個輸出、每個輸出都受 $n$ 個輸入影響，那就總共有 $m \times n$ 個偏微分。把這 $m \times n$ 個偏微分整齊排成一張 $m \times n$ 的表，就是**雅可比矩陣（Jacobian Matrix）** $J$：

| 函數類型 | 輸入 → 輸出 | 微分長什麼樣子 | 大小 |
|:---|:---|:---|:---|
| 單變數函數 | 1 個數 → 1 個數 | 導數 $f'(x)$ | 1 個數 |
| 多變數純量函數（如 Loss） | $n$ 維向量 → 1 個數 | 梯度 $\nabla f$ | $n$ 個數（向量） |
| 向量函數（如神經網路某一層） | $n$ 維向量 → $m$ 維向量 | **雅可比矩陣 $J$** | $m \times n$ 矩陣 |

把 $J$ 攤開來長這樣：

$$
J = \frac{\partial \mathbf{y}}{\partial \mathbf{x}} = \begin{bmatrix}
\frac{\partial y_1}{\partial x_1} & \frac{\partial y_1}{\partial x_2} & \cdots & \frac{\partial y_1}{\partial x_n} \\
\frac{\partial y_2}{\partial x_1} & \frac{\partial y_2}{\partial x_2} & \cdots & \frac{\partial y_2}{\partial x_n} \\
\vdots & \vdots & \ddots & \vdots \\
\frac{\partial y_m}{\partial x_1} & \frac{\partial y_m}{\partial x_2} & \cdots & \frac{\partial y_m}{\partial x_n}
\end{bmatrix}
$$

不要被那一大塊矩陣嚇到，抓準它的讀法就行：
- **第 $i$ 列（橫排）**就是第 $i$ 個輸出 $y_i$ 的梯度 $\nabla_{\mathbf{x}} y_i$
- **第 $(i, j)$ 格** $J_{ij} = \frac{\partial y_i}{\partial x_j}$ 的意思是：「**第 $j$ 個輸入動一點點，第 $i$ 個輸出會跟著動幾倍**」

直接手算一個 2 輸入 → 2 輸出的例子：

$$
y_1 = x_1^2 + 2x_2, \qquad y_2 = 3x_1 x_2
$$

對四個組合各自偏微，代入 $(x_1, x_2) = (2, 1)$：

$$
J = \begin{bmatrix}
\frac{\partial y_1}{\partial x_1} & \frac{\partial y_1}{\partial x_2} \\
\frac{\partial y_2}{\partial x_1} & \frac{\partial y_2}{\partial x_2}
\end{bmatrix}
= \begin{bmatrix}
2x_1 & 2 \\
3x_2 & 3x_1
\end{bmatrix}
\Bigg|_{(2,1)}
= \begin{bmatrix}
4 & 2 \\
3 & 6
\end{bmatrix}
$$

### 雅可比矩陣跟反向傳播有什麼關係？（VJP）

假設現在有多層向量函數串在一起，最後算出一個純量 loss $L$：

$$
\mathbf{x} \;\xrightarrow{\;f_1\;}\; \mathbf{h} \;\xrightarrow{\;f_2\;}\; \mathbf{y} \;\longrightarrow\; L
$$

有了雅可比矩陣，多變數連鎖律可以寫成極其乾淨的**矩陣連乘**（把梯度寫成列向量）：

$$
\frac{\partial L}{\partial \mathbf{x}} = \frac{\partial L}{\partial \mathbf{y}} \cdot \underbrace{\frac{\partial \mathbf{y}}{\partial \mathbf{h}}}_{J_2} \cdot \underbrace{\frac{\partial \mathbf{h}}{\partial \mathbf{x}}}_{J_1}
$$

到這裡，你會發現一件關鍵的事：**算矩陣連乘的時候，從左邊往右乘（反著算）跟從右邊往左乘（正著算），代價天差地遠！**

- 假設每一層都是 10,000 維，那 $J_1$ 跟 $J_2$ 各自都是 $10000 \times 10000$（一億個數字！），如果你先把 $J_2 J_1$ 乘出來，記憶體直接炸穿。
- 但最左邊的 $\frac{\partial L}{\partial \mathbf{y}}$ 因為 $L$ 是一個純量，它只是一個 $1 \times 10000$ 的**向量** $\mathbf{v}^\top$！
- 從左往右一路乘過去：$(\text{向量}) \times J_2 \to \text{向量}$，再 $\times J_1 \to \text{向量}$，全程只保留向量，**根本不用把整張雅可比矩陣真的存進記憶體裡**！

這個「一個上游傳回來的向量 $\mathbf{v}^\top$，乘上這一層的雅可比矩陣 $J$」的動作，就叫做 **VJP（Vector-Jacobian Product，向量-雅可比乘積）**。

**PyTorch 的反向傳播引擎，本質上就是一台從尾巴往回一路算 VJP 的機器。** 這也是為什麼 `loss.backward()` 預設要求 `loss` 必須是單一純量（如果你硬要對一個向量 `y` 呼叫 `y.backward(v)`，它會要求你傳一個同形狀的向量 `v`，算給你的就是 $\mathbf{v}^\top J$）。

直接用 PyTorch 驗證我們手算的 $J$ 跟 VJP：

```python
import torch

def f(x):
    return torch.stack([x[0]**2 + 2.0 * x[1], 3.0 * x[0] * x[1]])

x = torch.tensor([2.0, 1.0], requires_grad=True)
J = torch.autograd.functional.jacobian(f, x)
print("Jacobian J =\n", J)

# 驗證 VJP：假設後面傳回來的梯度向量 v = [10, -2]
v = torch.tensor([10.0, -2.0])
y = f(x)
y.backward(v)
print("手算 v @ J      =", (v @ J).tolist())
print("PyTorch x.grad  =", x.grad.tolist())
```

```
Jacobian J =
 tensor([[4., 2.],
        [3., 6.]])
手算 v @ J      = [34.0, 8.0]
PyTorch x.grad  = [34.0, 8.0]
```

手算一下 $\begin{bmatrix}10 & -2\end{bmatrix} \begin{bmatrix}4 & 2 \\ 3 & 6\end{bmatrix} = \begin{bmatrix}40-6 & 20-12\end{bmatrix} = \begin{bmatrix}34 & 8\end{bmatrix}$，跟 `y.backward(v)` 算出的 `x.grad` 一模一樣。

---

## 把矩陣塞進反向傳播：一整層神經元怎麼算梯度

實際訓練神經網路時，我們不會一次只算一筆資料、一顆神經元，而是把 $N$ 筆資料疊成一個矩陣 $X$，一次送進一整層（共 $D_{\text{out}}$ 顆神經元）做線性變換：

$$
Z = XW + b
$$

先把這四個張量的形狀對齊：

| 東西 | 形狀 | 意思 |
|:---|:---|:---|
| $X$ | $(N,\ D_{\text{in}})$ | $N$ 筆資料，每筆 $D_{\text{in}}$ 個輸入特徵 |
| $W$ | $(D_{\text{in}},\ D_{\text{out}})$ | 權重矩陣：每一欄對應一顆神經元 |
| $b$ | $(D_{\text{out}},)$ | 偏置向量：每顆神經元各一個門檻 |
| $Z$ | $(N,\ D_{\text{out}})$ | $N$ 筆資料，每筆得到 $D_{\text{out}}$ 顆神經元的輸出 |

把矩陣乘法拆回單一元素來看，第 $i$ 筆資料、第 $j$ 顆神經元的輸出就是：

$$
Z_{ij} = \sum_{k=1}^{D_{\text{in}}} X_{ik} W_{kj} + b_j
$$

現在假設後面那一層已經把 $\frac{\partial L}{\partial Z}$ 傳回來了（為了好寫，叫它 $dZ$，形狀跟 $Z$ 一樣是 $(N, D_{\text{out}})$，第 $(i, j)$ 格就是 $\frac{\partial L}{\partial Z_{ij}}$）。

我們要用剛剛的「分岔相加」推出這一層的三個梯度：$dW$、$dX$、$db$。

### 1. 算 $\frac{\partial L}{\partial W_{kj}}$

問自己一個問題：**$W_{kj}$ 這個權重，出現在哪些 $Z$ 裡面？**

看上面的式子：$W_{kj}$ 固定了「第 $k$ 個輸入 → 第 $j$ 顆神經元」，但它會被**每一筆資料 $i = 1, \dots, N$** 都拿去乘一次。
也就是說，在計算圖裡，$W_{kj}$ 分岔出 $N$ 條路，分別流進 $Z_{1j}, Z_{2j}, \dots, Z_{Nj}$。

分岔就要加起來：

$$
\frac{\partial L}{\partial W_{kj}} = \sum_{i=1}^{N} \frac{\partial L}{\partial Z_{ij}} \frac{\partial Z_{ij}}{\partial W_{kj}} = \sum_{i=1}^{N} dZ_{ij} \cdot X_{ik} = \sum_{i=1}^{N} (X^\top)_{ki}\, dZ_{ij}
$$

看最後那個總和：把 $i$ 消掉、留下 $(k, j)$，**那正好就是矩陣乘法 $X^\top \, dZ$ 的第 $(k, j)$ 格！**

$$
dW = X^\top \, dZ
$$

### 2. 算 $\frac{\partial L}{\partial X_{ik}}$

一樣問法：$X_{ik}$（第 $i$ 筆資料的第 $k$ 個特徵）被送進了**同一筆資料的所有輸出神經元 $j = 1, \dots, D_{\text{out}}$**。
分岔 $D_{\text{out}}$ 條路，加起來：

$$
\frac{\partial L}{\partial X_{ik}} = \sum_{j=1}^{D_{\text{out}}} \frac{\partial L}{\partial Z_{ij}} \frac{\partial Z_{ij}}{\partial X_{ik}} = \sum_{j=1}^{D_{\text{out}}} dZ_{ij} \cdot W_{kj} = \sum_{j=1}^{D_{\text{out}}} dZ_{ij}\, (W^\top)_{jk}
$$

這正好就是 $dZ \, W^\top$ 的第 $(i, k)$ 格：

$$
dX = dZ \, W^\top
$$

### 3. 算 $\frac{\partial L}{\partial b_j}$

偏置 $b_j$ 被加進了所有 $N$ 筆資料的第 $j$ 顆輸出，而且每條路的偏微都是 $\frac{\partial Z_{ij}}{\partial b_j} = 1$：

$$
\frac{\partial L}{\partial b_j} = \sum_{i=1}^{N} dZ_{ij} \cdot 1
$$

就是沿著第 0 維（batch 維度）全部加總：`db = dZ.sum(dim=0)`。

### 用 PyTorch 驗算

把我們手推的三條式子，跟 PyTorch 自動算出來的梯度對一次：

```python
import torch

torch.manual_seed(0)
X = torch.randn(4, 2, requires_grad=True)
W = torch.randn(2, 3, requires_grad=True)
b = torch.randn(3, requires_grad=True)
Y = torch.randn(4, 3)

Z = X @ W + b
loss = ((Z - Y) ** 2).mean()
loss.backward()

# 手推公式（MSE 對每個元素的導數是 2*(Z - Y) / 總元素數）
dZ = 2 * (Z.detach() - Y) / Y.numel()
dW_manual = X.detach().T @ dZ
dX_manual = dZ @ W.detach().T
db_manual = dZ.sum(dim=0)

print("dW 最大誤差:", (W.grad - dW_manual).abs().max().item())
print("dX 最大誤差:", (X.grad - dX_manual).abs().max().item())
print("db 最大誤差:", (b.grad - db_manual).abs().max().item())
```

```
dW 最大誤差: 5.960464477539063e-08
dX 最大誤差: 5.960464477539063e-08
db 最大誤差: 2.9802322387695312e-08
```

誤差在 $10^{-8}$（float32 的精準度極限），**完全吻合**。

<sub>（附贈一個偷懶速記法：忘記誰要轉置時，直接**對形狀**就好！$dW$ 的形狀一定要跟 $W$ 一樣是 $(D_{\text{in}}, D_{\text{out}})$，手上只有 $(N, D_{\text{in}})$ 的 $X$ 跟 $(N, D_{\text{out}})$ 的 $dZ$，唯一能消掉 $N$ 又湊出 $(D_{\text{in}}, D_{\text{out}})$ 的排法就只有 $X^\top dZ$。）</sub>

---

## 分類問題的數學：Softmax 與交叉熵（Cross-Entropy）

前面舉的例子都是預測連續數字（用 MSE 算誤差）。但如果今天是**多分類問題**（例如分貓、狗、鳥三類），數學規則會換一套。

### 先搞定表示法：Logits、One-hot 與 Softmax

有 $K$ 個類別時，模型最後一層會放 $K$ 顆神經元，吐出 $K$ 個任意實數分數 $z = [z_1, z_2, \dots, z_K]$，這些還沒轉成機率的原始分數叫做 **logits**。

而標準答案會寫成 **one-hot 編碼**：是哪一類，那一格就是 1，其餘都是 0（例如三類裡的「第 0 類貓」寫成 $y = [1, 0, 0]$）。

為了把任意實數分數 $z$（可能正、可能負、總和也不是 1）轉成一組「介於 0～1、且總和剛好是 1」的機率分布 $p$，我們用 **Softmax**：

$$
p_k = \frac{e^{z_k}}{\sum_{j=1}^{K} e^{z_j}}
$$

做兩件事而已：全部取 $e^{z_k}$（保證全部變正數，同時拉開大小差距），再除以總和（保證全部加起來等於 1）。

### 為什麼分類問題不用 MSE？

現在模型吐出機率 $p$，標準答案是 one-hot $y$，那直接拿 $(p - y)^2$ 當 loss 不行嗎？

可以跑，但**罰得不夠痛**。

假設正確答案是第 0 類（$y_0 = 1$）：
- 模型猜 $p_0 = 0.01$（錯得很離譜，幾乎確定不是第 0 類）
- 模型猜 $p_0 = 0.0001$（錯到離譜中的離譜）

在 MSE 眼裡，$(0.01 - 1)^2 = 0.9801$，$(0.0001 - 1)^2 = 0.9998$，**兩者幾乎沒差**；而且 Softmax 在極端值附近的斜率又很平，模型錯得越有自信，梯度反而越小，修都修不動。

我們需要一個「**錯得越有自信，懲罰越瘋狂**」的函數。

### 從高中對數出發：什麼是交叉熵（Cross-Entropy）？

別被「熵（entropy）」這個聽起來像熱力學的名字嚇跑，我們用高中學過的 $\log$ 從零把它造出來。

先定義一個概念叫**驚訝程度（自資訊量）** $I(p)$：假設模型預測某件事發生的機率是 $p \in (0, 1]$，結果這件事**真的發生了**，模型應該有多驚訝（也就是該被罰多少分）？

合理的要求只有三個：
1. 模型預測 $p = 1$（百分之百篤定它會發生），結果真的發生了 → 一點都不驚訝，懲罰是 **$0$**
2. 模型預測的 $p$ 越小，結果居然真的發生了 → 超級打臉，懲罰要**越大**，且當 $p \to 0$ 時懲罰衝向 **$+\infty$**
3. 如果兩件**獨立事件**同時發生（聯合機率是相乘 $p_A \cdot p_B$），總驚訝程度應該要**相加**：$I(p_A \cdot p_B) = I(p_A) + I(p_B)$

回想一下高中數學：哪個函數可以把「相乘變相加」、而且代入 1 會得到 0？

**對數 $\log$！**（$\log(1) = 0$，且 $\log(ab) = \log a + \log b$。）

唯一的小問題是：因為機率 $p$ 落在 $(0, 1]$，取完 $\log p$ 會是負數（或 0）。那就在前面加個負號讓它變正數：

$$
I(p) = -\log p
$$

<sub>（機器學習裡沒特別寫底數時，$\log$ 一律指**自然對數 $\ln$**，因為微分 $\frac{d}{dx}\ln x = \frac{1}{x}$ 最乾淨，不會多出一個 $\ln 2$ 常數。）</sub>

代入幾個數字感受一下 $-\ln p$ 有多兇：
- 猜 $p = 0.99 \implies -\ln(0.99) \approx 0.01$（幾乎不罰）
- 猜 $p = 0.50 \implies -\ln(0.50) \approx 0.69$
- 猜 $p = 0.01 \implies -\ln(0.01) \approx 4.61$
- 猜 $p = 0.0001 \implies -\ln(0.0001) \approx 9.21$
- 猜 $p \to 0 \implies -\ln(p) \to +\infty$

現在最後一步：假設真實世界裡每個類別出現的機率是 $y = (y_1, y_2, \dots, y_K)$，而你的模型猜的機率是 $p = (p_1, p_2, \dots, p_K)$。

按照真實機率 $y_k$ 去加權平均你的驚訝程度 $-\log p_k$，得到的「平均驚訝度」就叫做**交叉熵（Cross-Entropy）**：

$$
L = -\sum_{k=1}^{K} y_k \log p_k
$$

<sub>（順帶一提：如果連 $p$ 都換成真實分布自己 $-\sum_k y_k \log y_k$，那就叫**熵 Entropy**，衡量這件事本身的不確定性；拿別人的預測 $p$ 去配真實分布 $y$，才叫「交叉」熵。）</sub>

套回我們的分類問題！因為標準答案 $y$ 是 one-hot（只有正確類別 $c$ 是 1，其餘全部是 0），乘上 0 的項全部消失，整條嚇人的總和其實只剩下一項：

$$
L = -\log p_c
$$

翻譯成人話：**只看模型給「正確答案」的那一格打了多少機率，取負對數當懲罰。** 給越高分罰越輕，給越低分罰到爆表。

### 奇蹟發生的三行推導：$\frac{\partial L}{\partial z} = p - y$

既然我們剛剛學了雅可比矩陣，本來算 $\frac{\partial L}{\partial z}$ 可以先推 Softmax 的 $K \times K$ 雅可比矩陣 $\frac{\partial p}{\partial z}$ 再乘上 $\frac{\partial L}{\partial p}$，但算起來超煩。

其實只要**先把 $-\log p_c$ 展開再微**，三行高中微積分就能直接跳過整張雅可比矩陣：

把 Softmax $p_c = \frac{e^{z_c}}{\sum_{k=1}^{K} e^{z_k}}$ 代進 $L = -\log p_c$，利用高中對數規則 $\log\frac{a}{b} = \log a - \log b$：

$$
L = -\log p_c = -z_c + \log\left(\sum_{k=1}^{K} e^{z_k}\right)
$$

現在對任意一個輸入分數 $z_j$ 做偏微分！只需要兩條高中公式：$\frac{d}{du}\ln u = \frac{1}{u}$、$\frac{d}{du}e^u = e^u$。分兩種情況看：

**情況一：$j = c$（對正確類別的那一格微分）**

$$
\frac{\partial L}{\partial z_c} = -1 + \frac{e^{z_c}}{\sum_{k=1}^{K} e^{z_k}} = p_c - 1
$$

**情況二：$j \neq c$（對其他錯誤類別的格子微分）**

第一項 $-z_c$ 裡沒有 $z_j$，微掉變 0：

$$
\frac{\partial L}{\partial z_j} = 0 + \frac{e^{z_j}}{\sum_{k=1}^{K} e^{z_k}} = p_j - 0
$$

把兩種情況並排看：正確類別減 1、其他類別減 0，而 one-hot 向量 $y$ 正好就是「正確類別是 1、其他類別是 0」！

所以兩條直接合併成一條超乾淨的式子：

$$
\frac{\partial L}{\partial z_j} = p_j - y_j \qquad \Longrightarrow \qquad \nabla_z L = p - y
$$

<sub>是不是突然覺得數學也沒那麼欠扁了owob</sub>

如果一個 batch 有 $N$ 筆資料、loss 取平均（除以 $N$），梯度就跟著除以 $N$：$\frac{p - y}{N}$。

驗證一次：

```python
import torch
import torch.nn.functional as F

z = torch.tensor([[2.0, 1.0, -1.0]], requires_grad=True)
target = torch.tensor([0])  # 正確答案是第 0 類

loss = F.cross_entropy(z, target)
loss.backward()

p = torch.softmax(z.detach(), dim=1)
y_onehot = F.one_hot(target, num_classes=3).float()

print("softmax 機率 p :", p.numpy().round(6))
print("p - y          :", (p - y_onehot).numpy().round(6))
print("PyTorch z.grad :", z.grad.numpy().round(6))
```

```
softmax 機率 p : [[0.705385 0.259496 0.035119]]
p - y          : [[-0.294615  0.259496  0.035119]]
PyTorch z.grad : [[-0.294615  0.259496  0.035119]]
```

一字不差。

### 數值穩定性與第一個 PyTorch 經典地雷

上面展開式裡出現的 $\log\left(\sum_k e^{z_k}\right)$ 有個名字叫 **LogSumExp**。

為什麼實務上**絕對不要**自己先算 `exp` 再除以總和取 `log`？因為 `float32` 裡只要 $z$ 超過大約 `89`，$e^{z}$ 就會直接溢位成 `inf`，接著 `inf / inf` 變成 `nan`，整場訓練直接暴斃。

解法是利用恆等式，先把所有 $z_k$ 都減掉最大值 $M = \max_k z_k$：

$$
\log\sum_k e^{z_k} = M + \log\sum_k e^{z_k - M}, \qquad M = \max_k z_k
$$

減掉最大值之後，指數裡最大只會到 $e^0 = 1$，永遠不會爆。

PyTorch 的 `nn.CrossEntropyLoss`（或 `F.cross_entropy`）**內部已經幫你把 `log_softmax`（含 LogSumExp 技巧）和負對數似然 `NLLLoss` 合併好了**。

```python
import torch
import torch.nn.functional as F

z_big = torch.tensor([[1000.0, 1001.0, 999.0]])
target = torch.tensor([1])

# 土法煉鋼：直接 exp 會溢位變成 inf / nan
naive_p = torch.exp(z_big) / torch.exp(z_big).sum(dim=1, keepdim=True)
naive_loss = -torch.log(naive_p[0, target])

# PyTorch 內建（內部有 LogSumExp 減去最大值的技巧）
safe_loss = F.cross_entropy(z_big, target)

print("土法煉鋼 softmax :", naive_p)
print("土法煉鋼 loss    :", naive_loss)
print("PyTorch 內建 loss:", safe_loss.item())
```

```
土法煉鋼 softmax : tensor([[nan, nan, nan]])
土法煉鋼 loss    : tensor([nan])
PyTorch 內建 loss: 0.40760594606399536
```

但也正因為它內部已經內建了 softmax，這誕生了 PyTorch 新手排行榜第一名的翻車現場：

> **在模型最後一層多加了一個 `nn.Softmax()`，然後再把輸出餵進 `nn.CrossEntropyLoss()`。**

這樣等於做了**兩次 softmax**。程式不會報錯、loss 也會慢慢降，但你的輸出全被壓在 $[0, 1]$ 裡再做一次 softmax，最高機率永遠衝不上去、梯度被嚴重壓扁：

```python
import torch
import torch.nn.functional as F

logits = torch.tensor([[3.0, 0.5, -1.0]], requires_grad=True)
target = torch.tensor([0])

# 正確：直接丟未經 softmax 的原始分數（logits）
loss_ok = F.cross_entropy(logits, target)
loss_ok.backward()
grad_ok = logits.grad.clone()

# 錯誤：先 softmax 再丟進 CrossEntropyLoss（等於做兩次 softmax）
logits.grad.zero_()
loss_bad = F.cross_entropy(torch.softmax(logits, dim=1), target)
loss_bad.backward()
grad_bad = logits.grad.clone()

print(f"正確寫法 loss = {loss_ok.item():.4f}  grad = {grad_ok.numpy().round(4)}")
print(f"多做一次 loss = {loss_bad.item():.4f}  grad = {grad_bad.numpy().round(4)}")
```

```
正確寫法 loss = 0.0957  grad = [[-0.0912  0.0746  0.0166]]
多做一次 loss = 0.6120  grad = [[-0.0573  0.047   0.0103]]
```

**模型明明已經很有把握（logits 是 `[3.0, 0.5, -1.0]`），多做一次 softmax 卻害它的 loss 卡在 0.6120、梯度還縮小快一半。**

記死這條規矩：用 `nn.CrossEntropyLoss` 時，**模型最後一層直接輸出原始分數 `logits`，不要加 `Softmax`！**（`nn.BCEWithLogitsLoss` 也同理，不要先加 `Sigmoid`。）

---

## 為什麼深層網路會訓不動：梯度消失、爆炸與初始化

有了反向傳播，看起來想疊幾層就疊幾層對吧？

沒有那麼爽的事。連鎖律是「把沿路每一層的倍率全部**乘**起來」。
你有玩過複利就知道**連乘**有多可怕<sub>愛商用微積分qwo</sub>：
- 每一層稍微小一點（例如乘 `0.5`），疊 20 層就是 $0.5^{20} \approx 10^{-6}$ → **梯度消失（Vanishing Gradient）**
- 每一層稍微大一點（例如乘 `2.0`），疊 20 層就是 $2^{20} \approx 10^{6}$ → **梯度爆炸（Exploding Gradient）**

這件事主要被兩個東西主宰：**激活函數** 和 **權重初始化**。

### 激活函數與 Sigmoid 的原罪

神經網路每一層做完線性運算 $z = xW + b$ 之後，都會接一個非線性的**激活函數（activation function）**，不然疊再多層線性運算，乘開來都還是等於一層線性。

早期神經網路很愛用 **Sigmoid** 把數值壓到 $(0, 1)$：

$$
\sigma(z) = \frac{1}{1 + e^{-z}}
$$

對它微分，會得到一條很好背的公式：

$$
\sigma'(z) = \sigma(z)\bigl(1 - \sigma(z)\bigr)
$$

代入算一下最大值：當 $z = 0$ 時 $\sigma(0) = 0.5$，斜率最大也才 **$0.5 \times 0.5 = 0.25$**。
只要 $|z|$ 稍微大一點（例如 $z = 5$），斜率直接掉到 $0.0066$。

也就是說，誤差每往回穿過一層 Sigmoid，**最樂觀的情況也要打 25 折**。
穿過 10 層就是 $0.25^{10} \approx 9.5 \times 10^{-7}$，傳到前面幾層的時候梯度基本等於 0，前面的權重根本紋風不動。

這也是為什麼 **ReLU**（$\text{ReLU}(z) = \max(0, z)$，正的不動、負的歸零）當年一出直接統治江湖：正半邊斜率恆為 **1**，誤差往回傳不會被打折。

<sub>（當然 ReLU 也有自己的毛病：如果某顆神經元權重被調到對所有資料都算出 $z < 0$，它左半邊斜率是 0，就永遠醒不過來了，這叫 **Dying ReLU**。所以現在很多進階架構會換成 `LeakyReLU`、`SiLU` 或 `GELU`，把負半邊留一點點斜率或磨圓。）</sub>

### 權重初始化：亂猜也要猜得有規矩

訓練開始前，權重 $W$ 必須先隨機給一組初始值（不能全設成 0，不然所有神經元算出來都一樣，永遠學不出差別）。

但這個隨機數的「標準差」該設多少？直接用常態分布 $\mathcal{N}(0, 1)$ 行不行？

來算一下。看一層線性運算裡的單一輸出：$z = \sum_{i=1}^{n_{\text{in}}} w_i x_i$（其中 $n_{\text{in}}$ 是輸入維度）。
假設輸入 $x_i$ 和權重 $w_i$ 彼此獨立且平均都是 0，套用高中機率統計的變異數性質：

$$
\text{Var}(z) = \sum_{i=1}^{n_{\text{in}}} \text{Var}(w_i)\,\text{Var}(x_i) = n_{\text{in}} \cdot \text{Var}(w) \cdot \text{Var}(x)
$$

盯著中間那個係數：$n_{\text{in}} \cdot \text{Var}(w)$。如果輸入有 128 維、你又把 $\text{Var}(w)$ 設成 1，每過一層變異數就膨脹 128 倍，疊 10 層直接炸破天際！

所以想讓訊號傳過這一層後「大小不變」（也就是 $\text{Var}(z) = \text{Var}(x)$），這個係數就必須等於 **1**：

$$
\text{Var}(w) = \frac{1}{n_{\text{in}}} \quad \Longrightarrow \quad \text{std}(w) = \sqrt{\frac{1}{n_{\text{in}}}}
$$

這就是 **Xavier / Glorot 初始化**（完整版為了兼顧前向與反向，會取 $\text{Var}(w) = \frac{2}{n_{\text{in}} + n_{\text{out}}}$），適合對稱型激活函數（如 tanh、Sigmoid）。

那如果接的是 **ReLU** 呢？

因為 ReLU 會把**負的那一半全部砍成 0**，訊號的能量（變異數）過完 ReLU 會直接**腰斬**！
為了補回被腰斬的那一半，權重的變異數就得加倍：

$$
\text{Var}(w) = \frac{2}{n_{\text{in}}} \quad \Longrightarrow \quad \text{std}(w) = \sqrt{\frac{2}{n_{\text{in}}}}
$$

這就是何愷明（Kaiming He）在 2015 年提出的 **Kaiming / He 初始化**，也是現代 ReLU 網路的標配。

### 實測：10 層網路四組對照

直接疊一個 10 層、每層 128 顆神經元的網路，比較四種設定下的「末層輸出大小」與「第 1 層 vs 第 10 層的梯度大小」：

```python
import torch
import torch.nn as nn

def test_deep_net(act_name, init_name):
    torch.manual_seed(0)
    x = torch.randn(64, 128)
    layers = [nn.Linear(128, 128, bias=False) for _ in range(10)]
    for layer in layers:
        if init_name == "std=1.0":
            nn.init.normal_(layer.weight, 0, 1.0)
        elif init_name == "std=0.01":
            nn.init.normal_(layer.weight, 0, 0.01)
        elif init_name == "xavier":
            nn.init.xavier_normal_(layer.weight)
        elif init_name == "kaiming":
            nn.init.kaiming_normal_(layer.weight, nonlinearity="relu")

    h = x
    for layer in layers:
        h = layer(h)
        h = torch.sigmoid(h) if act_name == "sigmoid" else torch.relu(h)

    loss = h.mean()
    loss.backward()
    out_std = h.std().item()
    g1 = layers[0].weight.grad.abs().mean().item()
    g10 = layers[-1].weight.grad.abs().mean().item()
    print(f"{act_name:7s} + {init_name:8s} | 末層輸出 std={out_std:10.4e} | 第1層梯度={g1:10.4e} | 第10層梯度={g10:10.4e}")

test_deep_net("relu", "std=1.0")
test_deep_net("relu", "std=0.01")
test_deep_net("sigmoid", "xavier")
test_deep_net("relu", "kaiming")
```

```
relu    + std=1.0  | 末層輸出 std=7.3236e+08 | 第1層梯度=1.6692e+05 | 第10層梯度=2.1251e+05
relu    + std=0.01 | 末層輸出 std=7.3236e-12 | 第1層梯度=1.6692e-13 | 第10層梯度=2.1251e-13
sigmoid + xavier   | 末層輸出 std=1.1215e-01 | 第1層梯度=3.0642e-10 | 第10層梯度=9.1346e-04
relu    + kaiming  | 末層輸出 std=6.8206e-01 | 第1層梯度=1.2437e-03 | 第10層梯度=1.5834e-03
```

看這張表，一切都不用多解釋了：
- `std=1.0`：才 10 層，輸出就炸到 $7.3 \times 10^8$，下一步直接變 `NaN`
- `std=0.01`：輸出跟梯度雙雙萎縮到 $10^{-12} \sim 10^{-13}$，完全訓不動
- `sigmoid + xavier`：就算用了正確初始化，第 10 層梯度還有 $9 \times 10^{-4}$，傳回第 1 層只剩 $3 \times 10^{-10}$，**整整消失六個數量級**
- `relu + kaiming`：末層輸出穩在 `0.68`，第 1 層跟第 10 層梯度幾乎同一個量級（$1.2 \times 10^{-3}$ vs $1.6 \times 10^{-3}$）

<sub>好消息是，PyTorch 的 `nn.Linear` 預設就已經幫你套了 Kaiming Uniform 初始化，所以大部分時候不用自己手寫。但當你自己亂調 `nn.init` 或用 `torch.randn` 手搓權重的時候，忘記縮放就會直接看到上面第一行的煙火秀。</sub>

---

## PyTorch 是怎麼替你完成這堆破東西的：Autograd 拆解

數學講完了。現在把鏡頭轉向 PyTorch  那個只要一行 `loss.backward()` 就能把上面整套連鎖律全部算完的引擎，叫 **Autograd**。

它不是什麼預先寫死公式的黑魔法，而是用一種叫 **Define-by-Run（動態計算圖）** 的機制：

1. 當你把一個 Tensor 設成 `requires_grad=True`（`nn.Linear` 裡的權重預設就是 `True`）
2. 之後你拿它做**任何**加減乘除、矩陣乘法、激活函數，PyTorch 一邊算數值，一邊在背後**偷偷記帳**  每個算出來的結果 Tensor 都會掛一個 `grad_fn` 屬性，記著「我是哪個運算生出來的、輸入是誰」
3. 等你呼叫 `loss.backward()`，PyTorch 就從 `loss` 的 `grad_fn` 開始，沿著剛剛記下的帳本**一路倒著走回去**，把每一站的局部導數套進連鎖律乘起來，最後把結果塞進各個參數的 `.grad` 裡
4. 走完一趟，**這張計算圖立刻銷毀釋放記憶體**；下一輪前向傳播再重畫一張新的

```mermaid
flowchart LR
    subgraph FWD["前向傳播：一邊算值，一邊建圖（掛上 grad_fn）"]
        w["w (leaf)<br/>requires_grad=True"] --> mul["MulBackward0<br/>w * x"]
        x["x (常數)"] --> mul
        mul --> add["AddBackward0<br/>z = wx + b"]
        b["b (leaf)<br/>requires_grad=True"] --> add
        add --> sub["SubBackward0<br/>z - 10"]
        sub --> pow["PowBackward0<br/>L = (z-10)^2"]
    end
```

直接印出來看，那些 `grad_fn` 真的就掛在 Tensor 身上：

```python
import torch

x = torch.tensor(2.0)
w = torch.tensor(3.0, requires_grad=True)
b = torch.tensor(1.0, requires_grad=True)

z = w * x + b
L = (z - 10.0) ** 2

print("z.grad_fn :", z.grad_fn)
print("L.grad_fn :", L.grad_fn)
print("往回看一層 :", L.grad_fn.next_functions)

L.backward()
print("w.grad =", w.grad.item(), " b.grad =", b.grad.item())
print("z.grad =", z.grad, " (非葉節點預設不保留)")
```

```
z.grad_fn : <AddBackward0 object at 0x000001F369B4C340>
L.grad_fn : <PowBackward0 object at 0x000001F369B4C340>
往回看一層 : ((<SubBackward0 object at 0x000001F374EE5750>, 0),)
w.grad = -12.0  b.grad = -6.0
z.grad = None  (非葉節點預設不保留)
```

<sub>（實際跑的時候 `z.grad` 那行會跳一條 `UserWarning` 提醒你正在讀取非葉節點的 `.grad`，那是正常的。）</sub>

弄懂下面四個 Autograd 的運作規則，你大概就能避開 80% 的 PyTorch 靈異事件：

### 1. 為什麼一定要寫 `opt.zero_grad()`？（梯度是累加的）

PyTorch 算完梯度之後，放進 `.grad` 的動作是 **`+=`（累加）**，不是 `=`（覆蓋）！

忘記清梯度的下場：

```python
import torch

w = torch.tensor(2.0, requires_grad=True)
for i in range(3):
    loss = w ** 2   # 真實斜率一直是 2w = 4
    loss.backward()
    print(f"第 {i+1} 次 backward（沒清梯度）：w.grad = {w.grad.item()}")
```

```
第 1 次 backward（沒清梯度）：w.grad = 4.0
第 2 次 backward（沒清梯度）：w.grad = 8.0
第 3 次 backward（沒清梯度）：w.grad = 12.0
```

為什麼 PyTorch 要這樣設計，不乾脆每次自動覆蓋掉？有兩個很實際的理由：
- **多分支計算圖**本來就需要把不同路徑傳回來的梯度**加總**（前面講的「分岔相加」）
- **梯度累積（Gradient Accumulation）**：如果你的顯卡記憶體（VRAM）太小，一次塞不下 batch size 64，只能塞 16  你可以連續跑 4 次 batch size 16（每次把 `loss / 4` 再 `backward()`，**刻意不清梯度**），第 4 次才呼叫一次 `opt.step()` 和 `opt.zero_grad()`。數學上完全等價於 batch size 64！

所以「累加」是功能不是 bug  只是正常訓練每一輪要記得自己清掉。

### 2. 葉節點（Leaf Tensor）與非葉節點

像 `w`、`b` 這種由使用者（或 `nn.Linear`）直接建立、不是運算結果的張量，叫**葉節點（leaf tensor）**。
像 `z`、`L` 這種算出來的中間產物，叫**非葉節點**。

為了省記憶體，PyTorch 預設**只把梯度留在葉節點上**，中間產物算完梯度往回傳之後就丟掉了，所以上面 `z.grad` 是 `None`。如果你為了 debug 真的想看中間層的梯度，要在 `backward()` 之前呼叫 `z.retain_grad()`。

### 3. 切斷計算圖：`.detach()`、`torch.no_grad()`、`torch.inference_mode()`

不是每次跑前向都需要算梯度（例如驗證集評估、拿模型上線推論、或是印 log）。如果傻傻讓它繼續記帳，不只變慢，還會吃光記憶體。

三個工具的分工很明確：

| 寫法 | 作用範圍 | 什麼時候用 |
|:---|:---|:---|
| `t.detach()` | 單一 Tensor | 把某個值從計算圖摘下來當純常數用（不會往回傳梯度），但共用底層記憶體 |
| `with torch.no_grad():` | 整個區塊 | 區塊內不建計算圖、不追蹤梯度（常見於手動更新權重、一般評估） |
| `with torch.inference_mode():` | 整個區塊 | **推論／驗證首選**。比 `no_grad()` 更徹底，連張量版本號追蹤都關掉，更快更省（但區塊內產出的張量不能再拿去參與梯度計算） |

### 4. 計算圖是一次性的

同一份 `loss` 連續呼叫兩次 `loss.backward()` 會直接報錯，因為第一趟走完 PyTorch 就把中間暫存清掉省記憶體了。除非你在多任務／特殊演算法裡真的需要反傳兩次，才會傳 `loss.backward(retain_graph=True)`  一般訓練幾乎用不到，別亂開，開了很容易記憶體洩漏。

---

## 用標準 PyTorch 寫出真正的訓練管線

實際寫專案時，我們不會把所有層寫成一行、整包資料一次塞進去算，而是照著一套固定骨架來寫，把這五塊拼起來就是標準 PyTorch 寫法：

1. **繼承 `nn.Module` 自訂模型**：在 `__init__` 宣告層、在 `forward` 寫前向邏輯。比單純用 `nn.Sequential` 靈活得多（以後想寫分支、殘差、條件判斷都行）。
   - 如果需要自訂可訓練張量，包成 `nn.Parameter(...)`（`model.parameters()` 才抓得到它）
   - 如果有不訓練、但要跟著模型一起搬去 GPU 或存檔的常數張量（例如正規化的 mean/std），用 `self.register_buffer("name", tensor)`
2. **`Dataset` 與 `DataLoader`（分批訓練）**：資料集一大，GPU 記憶體根本一次塞不下全部資料；`DataLoader` 會把資料打散並切成一小批一小批（叫 **mini-batch**，例如每批 32 筆），每看完一批就用 `torch.optim.SGD` 做一次梯度下降 $w \leftarrow w - \eta \nabla_w L$。
3. **切分訓練集（Train）與驗證集（Val）**：不能拿考過的題目評分，要留一份沒看過的驗證集檢查模型是真的學會還是死背。
4. **`device` 管理**：統一寫 `device = torch.device("cuda" if torch.cuda.is_available() else "cpu")`，有 GPU 自動加速、沒 GPU 也能在 CPU 跑。
5. **訓練／驗證模式切換**：訓練前 `model.train()`，驗證前 `model.eval()` 配 `with torch.inference_mode():`。

來跑一個完整的例子：我們自己生成一份**三類別螺旋線（Spiral）**資料（一條直線完全切不開，但多層網路可以），只用最純粹的梯度下降 `torch.optim.SGD`，把整套標準管線從頭到尾走一遍（完全離線可跑，不用額外下載資料集）：

```python
import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import TensorDataset, DataLoader

# 1. 造一份三類別螺旋資料（600 筆：480 訓練 + 120 驗證）
def make_spiral(n_per_class=200, seed=0):
    rng = np.random.default_rng(seed)
    X_list, y_list = [], []
    for k in range(3):
        r = np.linspace(0.1, 1.0, n_per_class)
        t = np.linspace(k * 4.0, (k + 1) * 4.0, n_per_class) + rng.normal(0, 0.25, n_per_class)
        X_list.append(np.column_stack([r * np.sin(t), r * np.cos(t)]))
        y_list.append(np.full(n_per_class, k, dtype=np.int64))
    X = np.vstack(X_list).astype(np.float32)
    y = np.concatenate(y_list)
    idx = rng.permutation(len(y))
    return torch.from_numpy(X[idx]), torch.from_numpy(y[idx])

X_all, y_all = make_spiral(n_per_class=200, seed=0)
X_train, y_train = X_all[:480], y_all[:480]
X_val,   y_val   = X_all[480:], y_all[480:]

train_loader = DataLoader(TensorDataset(X_train, y_train), batch_size=32, shuffle=True)
val_loader   = DataLoader(TensorDataset(X_val, y_val),     batch_size=64, shuffle=False)

# 2. 繼承 nn.Module 定義模型
class SpiralMLP(nn.Module):
    def __init__(self, hidden=64, num_classes=3):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(2, hidden),
            nn.ReLU(),
            nn.Linear(hidden, hidden),
            nn.ReLU(),
            nn.Linear(hidden, num_classes),
        )

    def forward(self, x):
        return self.net(x)  # 直接回傳 logits，不要加 softmax！

# 3. 準備裝置、模型、損失函數與 SGD
torch.manual_seed(0)
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model = SpiralMLP().to(device)
loss_fn = nn.CrossEntropyLoss()
opt = torch.optim.SGD(model.parameters(), lr=0.2)
epochs = 120

# 4. 標準訓練迴圈
for epoch in range(1, epochs + 1):
    # --- 訓練階段 ---
    model.train()
    train_loss = 0.0
    for xb, yb in train_loader:
        xb, yb = xb.to(device), yb.to(device)
        logits = model(xb)
        loss = loss_fn(logits, yb)

        opt.zero_grad(set_to_none=True)
        loss.backward()
        opt.step()
        train_loss += loss.item() * len(xb)

    # --- 驗證階段 ---
    if epoch in (1, 20, 40, 80, 120):
        model.eval()
        correct = 0
        val_loss = 0.0
        with torch.inference_mode():
            for xb, yb in val_loader:
                xb, yb = xb.to(device), yb.to(device)
                logits = model(xb)
                val_loss += loss_fn(logits, yb).item() * len(xb)
                correct += (logits.argmax(dim=1) == yb).sum().item()
        print(f"epoch {epoch:3d} | train_loss={train_loss/len(X_train):.4f} | val_loss={val_loss/len(X_val):.4f} | val_acc={correct/len(X_val):.3f}")
```

```
epoch   1 | train_loss=1.0272 | val_loss=0.9377 | val_acc=0.617
epoch  20 | train_loss=0.2917 | val_loss=0.2399 | val_acc=0.958
epoch  40 | train_loss=0.0640 | val_loss=0.0723 | val_acc=0.992
epoch  80 | train_loss=0.0149 | val_loss=0.0488 | val_acc=0.992
epoch 120 | train_loss=0.0079 | val_loss=0.0411 | val_acc=0.992
```

40 個 epoch 驗證集正確率就衝到 **99.2%**，而且程式碼結構非常乾淨，以後不管你把 `SpiralMLP` 換成 CNN、ResNet 還是 Transformer，外面這套訓練骨架幾乎一行都不用大改。<sub>（至於有沒有比原始 SGD 更快更穩的更新方法？那是之後「優化器」篇章的事，先把最基本的跑穩再說。）</sub>

---

## PyTorch 踩坑大全與效能技巧：寫法不同，效能和結果真的會不同

前面前言說過：**如同普通程式一樣，不同的實現方法會導致不同的效能與結果。**
而且 PyTorch 最陰險的地方在於  **很多寫錯的地方根本不會報錯**，程式照常跑、loss 也在動，只是結果悄悄變爛或速度慢了十倍，讓你調參調到懷疑人生。<sub>順帶一提這就是前陣子在吵的AI Agent訓練投毒的元兇</sub>

下面分成兩半：**「會讓結果壞掉的坑」** 跟 **「會讓效能差一大截的技巧」**，每一個都直接跑給你看。

### 結果篇：程式不會報錯，但結果直接歪掉

#### 坑 1：廣播（Broadcasting）靜默把形狀炸成二維矩陣

這大概是 PyTorch 迴歸問題裡**最容易抓狂的 bug**。

模型的 `nn.Linear(32, 1)` 吐出來的形狀通常是 `(N, 1)`，但你的標籤 `target` 一不小心是一維的 `(N,)`。
兩者相減的時候，PyTorch **不會報錯**，而是啟動廣播機制，把 `(N, 1) - (N,)` 自動撐成 `(N, N)` 的兩兩相減矩陣！

```python
import torch

pred   = torch.tensor([[1.0], [2.0], [3.0]])  # 形狀 (3, 1)
target = torch.tensor([1.0, 2.0, 3.0])        # 形狀 (3,)  ← 少了一個維度

diff = pred - target
print("diff 的形狀:", diff.shape)
print("diff 的內容:\n", diff)
print("算錯的 MSE :", ((pred - target) ** 2).mean().item(), " ← 明明全對，loss 卻不是 0！")
print("正確的 MSE :", ((pred.squeeze(-1) - target) ** 2).mean().item())
```

```
diff 的形狀: torch.Size([3, 3])
diff 的內容:
 tensor([[ 0., -1., -2.],
        [ 1.,  0., -1.],
        [ 2.,  1.,  0.]])
算錯的 MSE : 1.3333333730697632  ← 明明全對，loss 卻不是 0！
正確的 MSE : 0.0
```

明明預測跟答案**一模一樣**，算出來的 loss 卻是 `1.333`，模型還會被逼著去把所有預測都往平均值靠攏。

**防呆習慣**：算 loss 前確認 `assert pred.shape == target.shape`，或者明確用 `pred.squeeze(-1)` / `target.unsqueeze(-1)` 把形狀對齊。

#### 坑 2：對 `CrossEntropyLoss` 多做一次 `Softmax`

前面已經算給你看過了，這裡再掛一次黑名單：**用了 `CrossEntropyLoss`，模型最後一層就別加 `Softmax`**；用了 `BCEWithLogitsLoss`，最後一層就別加 `Sigmoid`。想看機率的時候，在推論輸出那一步再手動 `torch.softmax(logits, dim=-1)` 就好。

#### 坑 3：驗證／推論忘記切 `model.eval()`

如果你的模型裡有 `Dropout` 或 `BatchNorm`：
- `Dropout` 在 `train()` 會隨機把神經元歸零；在 `eval()` 才會全部保留
- `BatchNorm` 在 `train()` 用當前 batch 的平均和標準差（順便更新滑動統計）；在 `eval()` 才用訓練時累積好的統計值

忘了切 `model.eval()`，同一筆資料丟進去兩次會給你**完全不同的答案**，更慘的是驗證集如果 batch size 設成 1，`BatchNorm` 在 `train()` 模式還會直接爆錯：

```python
import torch
import torch.nn as nn

torch.manual_seed(0)
net = nn.Sequential(nn.Linear(4, 4), nn.BatchNorm1d(4), nn.Dropout(0.5))
x = torch.randn(3, 4)

net.train()
out1 = net(x)
out2 = net(x)
print("train() 模式兩次輸出最大差:", (out1 - out2).abs().max().item())

net.eval()
with torch.inference_mode():
    out3 = net(x)
    out4 = net(x)
print("eval()  模式兩次輸出最大差:", (out3 - out4).abs().max().item())
```

```
train() 模式兩次輸出最大差: 2.819481134414673
eval()  模式兩次輸出最大差: 0.0
```

切完 `eval()` 驗證完，下一輪訓練前也**別忘了切回 `model.train()`**。

#### 坑 4：In-place 操作踩爆 Autograd

PyTorch 裡凡是**底線結尾**的函數（`add_()`、`relu_()`、`mul_()`）以及 `x += 1`、`x[0] = 0`，都是 **in-place（原地修改）** 操作，會直接覆寫原本記憶體裡的數值。

如果反向傳播的時候，某個節點的導數公式正好需要用到它原本的值（例如 Sigmoid 的導數是 $z(1-z)$，需要用到前向輸出 $z$），你中途把 $z$ 原地改掉了，一呼叫 `backward()` 就直接爆給你看：

```python
import torch

x = torch.tensor([2.0, 3.0], requires_grad=True)
z = torch.sigmoid(x)
try:
    z.add_(1.0)      # sigmoid 的導數需要用到原本的 z，原地改掉就爆了
    z.sum().backward()
except RuntimeError as e:
    print("爆掉了 ->", e)
```

```
爆掉了 -> one of the variables needed for gradient computation has been modified by an inplace operation: [torch.FloatTensor [2]], which is output 0 of SigmoidBackward0, is at version 1; expected version 0 instead. Hint: enable anomaly detection to find the operation that failed to compute its gradient, with torch.autograd.set_detect_anomaly(True).
```

**實務建議**：除非記憶體真的緊到非省不可，**前向計算一律用非 in-place 寫法**（`z = z + 1.0`、`nn.ReLU(inplace=False)`），省那一點點記憶體換來一堆 debug 時間完全不划算。

#### 坑 5：`view()` vs `reshape()` 與記憶體連續性

在 PyTorch 裡做 `.T`、`transpose()`、`permute()` 並**不會真的搬動記憶體裡的資料**，它只是改了「步長（stride）」的讀法，所以轉完之後張量在記憶體裡是**不連續（non-contiguous）**的。

- `view()` 要求記憶體一定要連續（保證零複製、超快），不連續就直接報錯
- `reshape()` 連續時跟 `view()` 一樣不複製，不連續時會自動幫你複製一份連續記憶體（等於 `.contiguous().view(...)`）

```python
import torch

a = torch.arange(6).reshape(2, 3)
b = a.T   # 轉置後記憶體不連續
print("b.is_contiguous() =", b.is_contiguous())
try:
    print(b.view(-1))
except RuntimeError as e:
    print("view() 失敗 ->", e)
print("reshape() 成功 ->", b.reshape(-1))
```

```
b.is_contiguous() = False
view() 失敗 -> view size is not compatible with input tensor's size and stride (at least one dimension spans across two contiguous subspaces). Use .reshape(...) instead.
reshape() 成功 -> tensor([0, 3, 1, 4, 2, 5])
```

平常不確定要不要共享記憶體時用 `reshape()` 最安全；但要知道它「有時會靜默觸發複製」，在對效能極度敏感的迴圈裡要心裡有數。

---

### 效能與記憶體篇：明明算同一件事，速度差好幾十倍

#### 技巧 1：千萬別寫 `total_loss += loss`，要寫 `loss.item()`

這大概是「跑了 100 個 batch 之後莫名其妙 OOM（記憶體爆炸）」的頭號元兇。

`loss` 是一個**連著整張計算圖的 Tensor**。如果你把每一批的 `loss` 直接加進 `total_loss`，Python 會把**這整個 epoch 所有 batch 的計算圖全部抓在手上不放**，記憶體一路飆到當機。

```python
import torch

w = torch.tensor(1.0, requires_grad=True)
bad_total = 0
good_total = 0.0
for _ in range(5):
    loss = (w * 2.0 - 3.0) ** 2
    bad_total = bad_total + loss          # 把整個計算圖串成一條越長越肥的鏈
    good_total += loss.item()             # 只拿純 Python 數字

print("bad_total  是 Tensor 且帶有 grad_fn:", type(bad_total).__name__, bad_total.grad_fn)
print("good_total 是純 float              :", type(good_total).__name__, good_total)
```

```
bad_total  是 Tensor 且帶有 grad_fn: Tensor <AddBackward0 object at 0x000001F374EE5480>
good_total 是純 float              : float 5.0
```

只要是拿來統計、印 log 的數值，一律用 `loss.item()`（在 GPU 上不想每個 step 都觸發 CPU-GPU 同步的話，則改用 `total_loss += loss.detach()`，等整個 epoch 結束再 `.item()` 一次！）。

#### 技巧 2：能向量化就絕對不要寫 Python `for` 迴圈

PyTorch 底層是 C++ / CUDA 寫的高度平行化函式庫。你寫一個 Python `for` 迴圈逐筆算，等於叫一台跑車每開一公尺就熄火重發一次：

```python
import time
import torch

torch.manual_seed(0)
A = torch.randn(512, 256)
B = torch.randn(256, 128)

t0 = time.perf_counter()
out_loop = torch.empty(512, 128)
for i in range(512):
    out_loop[i] = A[i] @ B
t_loop = (time.perf_counter() - t0) * 1000

t0 = time.perf_counter()
out_vec = A @ B
t_vec = (time.perf_counter() - t0) * 1000

print(f"Python for 迴圈: {t_loop:.2f} ms")
print(f"一次矩陣乘法    : {t_vec:.2f} ms  (快了 {t_loop / max(t_vec, 1e-6):.1f} 倍)")
print("結果最大誤差    :", (out_loop - out_vec).abs().max().item())
```

```
Python for 迴圈: 20.41 ms
一次矩陣乘法    : 0.63 ms  (快了 32.2 倍)
結果最大誤差    : 4.9591064453125e-05
```

光是 CPU 上小小一個 512×256 就差了 **32 倍**；搬到 GPU 上，這個差距會直接拉開到數百倍。

<sub>（順便留意最後一行：兩種寫法誤差有 $5 \times 10^{-5}$，不是算錯，是因為底層 BLAS 矩陣乘法的浮點數加法順序跟逐列算不一樣，浮點數加法不滿足結合律！這也是「不同寫法會帶來些微結果差異」的真實案例。）</sub>

#### 技巧 3：推論一律套 `torch.inference_mode()`

不只省下大量中間激活值的記憶體，連前向本身都會變快：

```python
import time
import torch
import torch.nn as nn

torch.manual_seed(0)
layers = []
for _ in range(20):
    layers += [nn.Linear(64, 64), nn.ReLU()]
deep = nn.Sequential(*layers)
x_in = torch.randn(32, 64)

# 預熱
for _ in range(5):
    _ = deep(x_in)

t0 = time.perf_counter()
for _ in range(200):
    y1 = deep(x_in)
t1 = (time.perf_counter() - t0) * 1000

t0 = time.perf_counter()
with torch.no_grad():
    for _ in range(200):
        y2 = deep(x_in)
t2 = (time.perf_counter() - t0) * 1000

t0 = time.perf_counter()
with torch.inference_mode():
    for _ in range(200):
        y3 = deep(x_in)
t3 = (time.perf_counter() - t0) * 1000

print(f"預設（建圖）   : {t1:.2f} ms  requires_grad={y1.requires_grad}")
print(f"no_grad()      : {t2:.2f} ms  requires_grad={y2.requires_grad}")
print(f"inference_mode : {t3:.2f} ms  requires_grad={y3.requires_grad}")
```

```
預設（建圖）   : 207.79 ms  requires_grad=True
no_grad()      : 168.66 ms  requires_grad=False
inference_mode : 156.39 ms  requires_grad=False
```

#### 技巧 4：幾個實戰馬上用得上的小習慣

最後打包四個沒有什麼廢話、但在寫 GPU 訓練時非常賺的小習慣：

| 慢／差寫法 | 好寫法 | 為什麼 |
|:---|:---|:---|
| `torch.zeros(100, 100).to(device)` | `torch.zeros(100, 100, device=device)` | 直接在目標裝置建好，省一次 CPU → GPU 搬運 |
| `opt.zero_grad(set_to_none=False)` | `opt.zero_grad(set_to_none=True)` | 直接把 `.grad` 設成 `None` 而不是逐格填 0，少一次記憶體寫入（PyTorch 2.0 起已成預設） |
| `DataLoader(ds, batch_size=64)` | `DataLoader(ds, batch_size=64, pin_memory=True)` 配 `xb.to(device, non_blocking=True)` | 用鎖頁記憶體加速 CPU → GPU 非同步傳輸（使用 GPU 時有效） |
| 全程 `float32` 硬算大模型 | `with torch.amp.autocast(device_type="cuda"):` | 自動混合精度（AMP），矩陣乘法改用 `fp16` / `bf16`，速度翻倍、VRAM 減半 |

---

## 到這裡，你手上有什麼

把這篇的脈絡串成一張圖：

```mermaid
flowchart TD
    A["多變數 loss<br/>偏微分 ∂ 與梯度 ∇"] -->|"輸入輸出都是向量"| J["雅可比矩陣 J 與 VJP<br/>向量函數的連鎖律"]
    J -->|"打包成批次線性層"| B["矩陣反向傳播<br/>dW = X^T dZ, dX = dZ W^T"]
    B -->|"分類需要更兇的懲罰"| C["Softmax + 交叉熵 -log p<br/>dL/dz = p - y 與 LogSumExp"]
    B -->|"疊深之後連乘會炸或歸零"| D["激活函數與初始化<br/>ReLU + Kaiming He"]
    C & D -->|"手推會死人"| F["PyTorch Autograd<br/>動態計算圖與 grad_fn"]
    F -->|"寫進專案"| G["標準訓練管線<br/>nn.Module + DataLoader + 避坑與效能技巧"]
```

你現在應該能回答這些：

- 偏微分 $\frac{\partial L}{\partial w_1}$ 在算什麼？把其他變數全部當常數凍住，只看 $w_1$ 動一點點對 $L$ 的影響
- 為什麼往梯度的**反方向** $-\nabla L$ 走，loss 會掉最快？因為 $\Delta L \approx \nabla L \cdot \Delta w = \|\nabla L\|\|\Delta w\|\cos\theta$，夾角 $180^\circ$ 時 $\cos\theta = -1$ 最小
- 計算圖遇到分岔怎麼處理？單線一路乘，分岔把各路梯度加起來
- 雅可比矩陣 $J$ 是什麼，PyTorch 為什麼不把它整張建出來？$J$ 是向量對向量的 $m \times n$ 偏微分矩陣；直接存會吃爆記憶體，所以 PyTorch 從純量 loss 往回一路算向量乘矩陣（VJP）
- `dW = X.T @ dZ` 背後為什麼不是巧合？$W_{kj}$ 被所有 batch 資料共用，把 $N$ 條分岔路徑加起來正好是矩陣乘法
- 交叉熵裡的 $-\log p$ 是怎麼來的？用來衡量「驚訝程度」：$p=1$ 時為 0、$p \to 0$ 時衝向無窮大，且符合獨立事件機率相乘、驚訝度相加的對數性質
- 為什麼用 `nn.CrossEntropyLoss` 時模型最後**不能**加 `Softmax`？它內部已經用數值穩定的 `log_softmax` 做過一次了，再加會變兩次 softmax、壓扁梯度
- 為什麼深層 Sigmoid 網路會梯度消失？$\sigma'(z)$ 最大才 0.25，連乘十層直接剩 $10^{-6}$
- Kaiming 初始化為什麼是 $\sqrt{2/n_{\text{in}}}$？為了讓訊號變異數跨層不縮不爆，分子乘 2 是補回 ReLU 砍掉負半邊造成的能量腰斬
- 為什麼每次迭代都要 `opt.zero_grad()`？PyTorch 預設把梯度累加（`+=`），不清會越疊越大；但這也讓小顯卡能做梯度累積
- `loss.item()`、`model.eval()`、`torch.inference_mode()` 各自防什麼坑？防計算圖記憶體洩漏、防 Dropout/BatchNorm 推論亂跳、關掉建圖與追蹤加速推論
- `(N, 1) - (N,)` 為什麼會害模型悄悄學壞？靜默廣播成 `(N, N)`，完全不報錯但算出來的 MSE 徹底錯掉


---

## 下一篇

數學地基打完了，PyTorch 這把武器也磨利了。

接下來我們會繼續往真實的模型架構前進（像處理圖片空間結構的 **CNN**，還有之後會補上的進階優化器與訓練技巧）一步步把現代深度學習的拼圖拼起來。

---

<sub>文章裡每一段程式碼都是實際跑過的，輸出直接貼上來沒有修飾。你複製下去應該會得到一樣的數字（有固定亂數種子，時間類的實測會依機器不同略有差異）。跑不出來或哪裡看不懂，去問 AI (⁠・⁠∀⁠・⁠)，~~當然如果你認識我也能來問我~~(⁠ㆁ⁠ω⁠ㆁ⁠)</sub>
