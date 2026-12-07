# ASHVIGIL — Master Blueprint & Quy Trình Triển Khai Hệ Thống Kỹ Năng Anh Hùng (v3.0)

> **Cơ sở mã nguồn kiểm chứng:** `korlendev/ASHVIGIL` (`main` @ `92f812b` – *Release v1.0.3*)  
> **Tài liệu đối chiếu:** Đề xuất ChatGPT (v2.1) & Đề xuất/Prompt của Claude (`Prompt ky nang 5 nhan vat.txt`)  
> **Trạng thái workspace:** Tài liệu thiết kế & điều phối kỹ thuật — **tuyệt đối không sửa đổi bất kỳ mã nguồn hay file dự án nào**.

---

## Mục Lục
1. [Kết Quả Deep-Search Mã Nguồn Thực Tế (`92f812b`)](#1-kết-quả-deep-search-mã-nguồn-thực-tế-92f812b)
2. [Nhận Xét & Đối Chiếu Hai Tài Liệu Tham Khảo](#2-nhận-xét--đối-chiếu-hai-tài-liệu-tham-khảo)
3. [Kiến Trúc Hệ Thống & Thiết Kế Cân Bằng Tối Ưu (v3.0)](#3-kiến-trúc-hệ-thống--thiết-kế-cân-bằng-tối-ưu-v30)
4. [Đặc Tả Kỹ Năng Chi Tiết 5 Nhân Vật × 3 Chiêu + Combo](#4-đặc-tả-kỹ-năng-chi-tiết-5-nhân-vật--3-chiêu--combo)
5. [Đặc Tả UI / UX Toàn Diện (Trong Trận & Ngoài Trận)](#5-đặc-tả-ui--ux-toàn-diện-trong-trận--ngoài-trận)
6. [Bảng Tổng Hợp Quy Trình Làm Việc Chuẩn Kỹ Sư Game](#6-bảng-tổng-hợp-quy-trình-làm-việc-chuẩn-kỹ-sư-game)
7. [Bộ Prompt Chia Nhỏ Chuẩn Thực Thi (5 Đợt)](#7-bộ-prompt-chia-nhỏ-chuẩn-thực-thi-5-đợt)

---

## 1. Kết Quả Deep-Search Mã Nguồn Thực Tế (`92f812b`)

### 1.1. Kiến trúc & Hệ thống đang vận hành
- **Tech Stack:** React 19, TypeScript, Vite 8, HTML5 Canvas2D (`PixelSwarmEngine`), Capacitor Android (`@capacitor/core` 8.0.0), Web Audio tổng hợp (`retroAudio`).
- **Phân lớp HUD & Điều khiển:**
  - `src/game/hudBars.ts` (`HudBars`): Vẽ thanh HP + Stamina ở góc trên trái (`top`) và thanh XP chạy ngang đáy màn hình (`bottom`) bằng Canvas2D, tự động tính `bottomReserve()` và `topHeight()` theo `env(safe-area-inset-*)` và `isRotated()`.
  - `src/game/minimap.ts` (`Minimap`): Vẽ bản đồ thu nhỏ góc trên phải bằng Canvas2D, trả về `reservedWidth()`.
  - `src/game/touchControls.ts` (`TouchControls`): Joystick cố định tại điểm chạm nửa trái (`this.zone`), nút Lướt/Chạy bên phải (`this.hit` có tâm tại `bx = w - pad.r - m - B * 1.15`, `by = bottom - B * 1.15`), hỗ trợ đa chạm độc lập và `isRotated()`.
  - `src/components/GameHud.tsx`: Ghép Canvas2D HUD + bộ đếm thời gian/giết/vàng/nút Pause + Compact Mobile Stats (`hud-compact-stats`) + `BossHealthBar`.
  - `src/App.tsx`: Nhận `onHudUpdate` tiết chế (mỗi `0.08s`) và `onFrameTelemetry` (`60fps` qua ref `frameListenerRef` để không bắt React re-render 60 lần/giây).
- **Trạng thái file kỹ năng & Test:**
  - `src/game/heroSkills.ts` **đã tồn tại sẵn trong repo dưới dạng file rỗng `0 byte`**.
  - `package.json` **đã có sẵn** `"test": "tsx --test src/game/rules.test.ts"`, `"lint": "tsc --noEmit"`, `"build": "vite build"`. Lưu ý: lệnh `npm test` hiện đang trỏ cứng vào `src/game/rules.test.ts`, vì vậy khi thêm `src/game/heroSkills.test.ts` cần cập nhật script `"test"` để chạy cả 2 file test.

### 1.2. Thực tế 8 Boss & Cơ chế Hitbox (`bossSkills.js` + `engine.ts`)
- Dự án đã có đầy đủ **8 boss**:
  - **4 boss cũ:** `treantBoss` (`mocVuong`, giây 48), `crimsonBoss` (`huyetGiap`, giây 88), `overlord` (`nhatThuc`, giây 122), `boss` (`hacVuong`, giây 152).
  - **4 boss mới:** `bangHau`, `viemMa`, `docHau`, `loiVuong` (xuất hiện trong Viễn Chinh và Vô Tận sau Hắc Vương).
- **Xác minh quan trọng:** Trong `src/game/bossSkills.js` (và `bossSkills.d.ts`), bảng `BOSS_CONFIG` và hàm `hitsBoss(key, boss, x, y, r)` **đã hỗ trợ đầy đủ cả 8 boss**. Trong `engine.ts`, phương thức `enemyHitsCircle(enemy, x, y, r)` đã gọi thống nhất `hitsBoss(toBossKey(enemy.kind), enemy, x, y, r)` cho mọi boss và `circlesOverlap` cho quái thường.

### 1.3. Đường cong XP & Thông số Máu Quái/Boss thực tế (`rules.ts` + `engine.ts`)
- **Công thức XP (`xpRequiredForLevel`):** `Math.round(22 + (lv - 1) * 26 + Math.pow(lv - 1, 1.76) * 12)`

| Cấp độ | XP để lên cấp kế | Tổng XP tích lũy từ Lv1 | Trạng thái mở khóa kỹ năng |
| :---: | :---: | :---: | :--- |
| **Lv 1** | 22 | 0 | **Chiêu 1 — Bậc I** |
| **Lv 2** | 60 | 22 | — |
| **Lv 3** | 115 | 82 | **Chiêu 1 — Bậc II** |
| **Lv 4** | 183 | 197 | — |
| **Lv 5** | 264 | 380 | **Chiêu 1 — Bậc III + Mở Chiêu 2 — Bậc I** |
| **Lv 6** | 356 | 644 | **Chiêu 2 — Bậc II** |
| **Lv 7** | 459 | **1.000** | **Mở Ultimate — Bậc I** |
| **Lv 8** | 573 | 1.459 | — |
| **Lv 9** | 696 | **2.032** | **Ultimate — Bậc II** |
| Lv 10 | 830 | 2.728 | *(Quá xa trong trận Standard 180s)* |

- **Máu gốc quái thường (`engine.ts`):** `bat` 24, `slime` 30, `spider` 32, `bomber` 36, `wasp` 38, `cultist` 50, `leech` 60, `wraith` 64, `skeleton` 78, `mender` 78, `shieldman` 145, `golem` 150 (`elite` 260). Ở giây 90 (Medium), `hpMultiplier ≈ 2.28`; ở giây 152, `hpMultiplier ≈ 3.15`.
- **Máu gốc 8 Boss (`engine.ts`) & Ngưỡng trần sát thương theo thiết kế:**

| Boss | Key `BossSkillKey` | Thời điểm (Standard) | Base HP | HP thực tế Standard (Medium) | Trần C1 (3%) | Trần C2 (5%) | Trần Ulti (12%) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Mộc Vương | `mocVuong` (`treantBoss`) | 48s | 3.200 | ~5.376 | 161 | 269 | 645 |
| Huyết Giáp | `huyetGiap` (`crimsonBoss`) | 88s | 4.800 | ~10.800 | 324 | 540 | 1.296 |
| Nhật Thực | `nhatThuc` (`overlord`) | 122s | 7.200 | ~19.656 | 590 | 983 | 2.359 |
| Hắc Vương | `hacVuong` (`boss`) | 152s | 9.500 | **~29.925** | **898** | **1.496** | **3.591** |
| Băng Hậu | `bangHau` | Viễn Chinh / Vô Tận | 9.200 | Scale theo stage/vòng | 3% maxHp | 5% maxHp | 12% maxHp |
| Viêm Ma | `viemMa` | Viễn Chinh / Vô Tận | 10.500 | Scale theo stage/vòng | 3% maxHp | 5% maxHp | 12% maxHp |
| Độc Hậu | `docHau` | Viễn Chinh / Vô Tận | 9.600 | Scale theo stage/vòng | 3% maxHp | 5% maxHp | 12% maxHp |
| Lôi Vương | `loiVuong` | Viễn Chinh / Vô Tận | 10.200 | Scale theo stage/vòng | 3% maxHp | 5% maxHp | 12% maxHp |

### 1.4. Các điểm kỹ thuật nhạy cảm trong `engine.ts` cần khóa chặt
1. **`damageEnemy()`**:
   - Chỉ tính chí mạng (`isCrit`) khi `Boolean(sourceWeaponId)` là đúng — và nếu truyền `sourceWeaponId` thì nó lại cộng dồn sát thương kỹ năng vào `weapon.damageDealt` (làm sai bảng tổng kết vũ khí cuối trận) đồng thời tự kích hoạt synergy `arc + burnTimer` (`+35%`).
   - Khi `knockbackForce > 0`, nó vẫn đẩy lùi boss với hệ số `kbResistance = 0.08`.
2. **`damagePlayer()`**:
   - Hiện chỉ trừ `flatReduce = passives.ward * 3 + metaUpgrades.shield` rồi trừ thẳng vào `this.hp`, **chưa có lớp khiên bảo hộ (`playerShield`)**.
3. **`EnemyEntity.aiState`**:
   - Đã có sẵn `'seek' | 'windup' | 'dash' | 'recover'` — rất thuận lợi để Paladin C1 ngắt đòn đang gồng (`aiState === 'windup'`).
4. **Dữ liệu tổng kết (`RunSummary`) & Màn ngoài trận (`TitleScreen.tsx`, `Modals.tsx`)**:
   - `TitleScreen.tsx` (Deploy), `HandbookModal`, `PauseModal`, `GameOverModal` đều đọc từ `TRANSLATIONS[language]` và `HEROES[id]`. Chưa có phần hiển thị 3 kỹ năng chủ động của tướng ở các màn này.

---

## 2. Nhận Xét & Đối Chiếu Hai Tài Liệu Tham Khảo

| Tiêu chí | Đề xuất ChatGPT (v2.1) | Đề xuất Claude | Đánh giá kỹ sư & Tối ưu ở v3.0 |
| :--- | :--- | :--- | :--- |
| **Bảng số liệu cân bằng** | Thiếu toàn bộ số liệu sát thương, bán kính, thời lượng, % khiên → AI sẽ tự bịa. | Có đủ bảng số liệu cho cả 15 chiêu, bám sát máu quái (24–260) và boss (3.2k–10.5k base). | **Kế thừa bảng số Claude**, tinh chỉnh nhẹ Ranger & hiệu ứng trạng thái dùng chung. |
| **Lộ trình mở khóa** | Ultimate Rank II ở **Lv10** (2.728 XP) — hầu như không thể đạt trong Standard 180s. | Hạ Ultimate Rank II xuống **Lv9** (2.032 XP), giữ Lv1/3/5/6/7. | **Hợp lý**. Đợt 3 đo thời điểm đạt Lv7 thực tế ở Standard Medium (mục tiêu `≤ 120s`). |
| **Thiết kế chiêu & Trùng vũ khí** | Volt C2 (*Chain Surge*) trùng vũ khí `arc`; Pyro C1 (*Cinder Burst*) trùng vũ khí `nova`. | Đổi Volt C2 thành **Lôi Bộ**, Pyro C1 thành **Quạt Hỏa**, Reaper C2 thêm **kéo quái**, thêm **Combo đánh dấu → kích nổ**. | **Rất hay**, tạo gameplay chủ động hoàn toàn khác vũ khí tự động. **Sửa thêm lỗ hổng Combo của Ranger** (xem Mục 3.2). |
| **Cảm giác tay & Chống sốt ruột** | 8 / 16 / 40s độc lập, không có cơ chế rút ngắn CD hay buffer. | Hạ quái giảm hồi Ulti (`-0.15s` thường / `-3s` tinh anh, cap `-16s`), input buffer `0.3s`, vừa mở dùng ngay. | **Xuất sắc**. Ulti thực chiến còn ~22–24s khi quái đông, không bị "cất kho". |
| **Giới hạn chống phá game** | Không giới hạn khiên, hồi máu hay sát thương boss. | Cap boss `3% / 5% / 12%` maxHP/lần tung, cap khiên `40%`, cap hồi máu `12%`, boss không stun/knockback. | **Chuẩn**. Bổ sung: ép `knockbackForce = 0` khi đánh boss trong `damageEnemy()`. |
| **Độ khớp codebase (`92f812b`)** | Nghĩ `package.json` chưa có `test`, chưa biết 4 boss mới. | Biết 8 boss nhưng ghi nhầm *"4 boss cũ dùng hitsBoss(); 4 boss mới dùng hitbox hiện có"*. | **Chỉnh lại chuẩn 100%:** `hitsBoss()` và `enemyHitsCircle()` đã dùng chung cho **cả 8 boss**. |
| **UI trong & ngoài trận** | Mô tả chung chung *"không đè nhau"*, quên mất thanh khiên và các màn ngoài trận. | Có kích thước nút (52/64px) và vòng cung quanh Dash, nhưng vẫn thiếu chi tiết `HudBars` shield, vị trí banner mở khóa tránh `BossHealthBar`, icon pixel, và UI Deploy/Handbook/Pause. | **Bổ sung đầy đủ đặc tả UI v3.0 ở Mục 5** (cả In-Combat lẫn Out-of-Combat). |

---

## 3. Kiến Trúc Hệ Thống & Thiết Kế Cân Bằng Tối Ưu (v3.0)

### 3.1. Kiến trúc Module & Tách biệt Trách nhiệm
1. **`src/game/heroSkills.ts` (Điền vào file 0 byte hiện có — Pure Logic & Config):**
   - Chứa `SKILL_UNLOCK_MILESTONES` (mốc level có thể cấu hình tại 1 nơi duy nhất).
   - Chứa bảng thông số đầy đủ của 5 hero × 3 kỹ năng (`HERO_SKILLS_CONFIG`).
   - Chứa các hàm thuần (pure functions) dễ unit-test không cần DOM/Canvas:
     - `resolveHeroSkillRanks(level, heroId, enabledHeroes?)`
     - `createInitialHeroSkillState(heroId)`
     - `stepHeroSkillCooldowns(state, dt, isPaused)`
     - `applyKillUltimateCdr(state, isElite)` *(trừ 0.15s / 3s, tôn trọng trần 16s mỗi chu kỳ)*
     - `computeHeroSkillDamage(baseDmg, heroDamageMult, passives, meta, waveHpMult)`
     - `clampPlayerShieldAdd(currentShield, maxHp, addAmount)` *(trần 40% maxHp)*
     - `clampBossSkillDamage(bossId, bossMaxHp, slot, rawDamage, castDamageMap)` *(trần 3% / 5% / 12%)*
2. **`src/game/types.ts`:**
   - Thêm: `HeroSkillSlot = 'skill1' | 'skill2' | 'ultimate'`, `HeroSkillId`, `HeroSkillSnapshotItem`, `HeroSkillBannerEvent`, `HeroSkillHudSnapshot`.
   - Mở rộng `HudSnapshot` thêm `heroSkills: HeroSkillHudSnapshot` và `playerShield: number` (hoặc đưa `playerShield` vào cả `LiveFrameTelemetry` để `HudBars` cập nhật mượt `60fps`!).
   - Mở rộng `RunSummary` thêm `skillDamageDealt?: number`.
3. **`src/game/engine.ts`:**
   - Giữ trạng thái runtime: cooldowns, input buffer (`0.3s` per slot), `ultiKillCdrAccum` (reset khi Ulti bắt đầu hồi xong/tung lại), `playerShield`, `playerDamageReductionTimer / Factor` (cho Paladin Thánh Địa & Pyro Ulti), `skillDamageDealt`, các vùng hiệu ứng kỹ năng (Vùng Thánh Địa, Bẫy Rễ Gai, Mưa Tên Đánh Dấu, Tia Sét Thiên Lôi, Đợt Dung Nham, Sóng Thánh Quang, Lượt Tử Thần) theo object pool / giới hạn phần tử.
   - Mở rộng `EnemyEntity` thêm các trường nhẹ không cấp phát object thừa:
     - `shockMarkTimer`, `judgeMarkTimer`, `rootSnareTimer`, `bloodSigilTimer`, `bloodSigilRank` (hoặc 1 cặp `skillMarkType`, `skillMarkTimer`, `skillMarkRank` gọn nhẹ + riêng `bloodSigil` dot tick).
   - Mở rộng `damageEnemy()` với tham số tùy chọn `skillOpts?: { slot: HeroSkillSlot; castTracker?: Map<number, number>; allowCrit?: boolean; noKnockbackBoss?: boolean }` để giữ nguyên cơ chế khiên quái, kill/XP/vàng, crit theo hero, **không làm bẩn `weapon.damageDealt`**, và tự kẹp trần boss 3%/5%/12%.
   - Mở rộng `damagePlayer()` trừ `this.playerShield` trước `this.hp` sau khi áp dụng giảm sát thương.
4. **`src/game/audio.ts`:**
   - Thêm các cue Web Audio nhẹ, rõ nét, không chói tai: `playSkillUnlock()`, `playSkillReady()`, `playComboBurst()`, `playHeroSkillCast(heroId, slot)`.
5. **`src/game/i18n.ts`:**
   - Bổ sung đầy đủ tiếng Việt & tiếng Anh cho: 15 tên chiêu, mô tả ngắn, mô tả Combo, nhãn thông báo mở khóa, nhãn phím tắt `Q / E / F`, nhãn Khiên, mục Sổ tay Kỹ năng Anh hùng, dòng Sát thương kỹ năng trong tổng kết.

### 3.2. Bốn tinh chỉnh Game Feel then chốt trong v3.0
1. **Khắc phục lỗ hổng Combo của Ranger:**
   - Bẫy Rễ Gai (`C2`) gắn dấu **Quấn Rễ (`5s`)**, giữ hiệu lực thêm **`1.5s`** ngay cả khi quái/boss bước ra khỏi bẫy.
   - Tên `C1` trúng mục tiêu đang có **Quấn Rễ** gây **`+50%` sát thương** và **bật văng 2 gai phụ** vào các mục tiêu quanh `90px` — bảo đảm người chơi vẫn nổ Combo sướng tay dù Boss di chuyển ra rìa bẫy.
2. **Dùng chung `burnTimer` cho Pyro:**
   - Pyro `C1` (*Quạt Hỏa*) ghi trực tiếp vào `enemy.burnTimer = Math.max(enemy.burnTimer, 3.5)` để kết hợp tự nhiên với vũ khí `arc` (+35% synergy) và kích nổ chuẩn khi bật `C2` (*Giáp Nham Hỏa*).
3. **Nhịp bấm mượt tay (Zero-Impatience Loop):**
   - Mở khóa là **SẴN SÀNG ngay (`0s` CD)**.
   - Nhấn sớm `≤ 0.3s` trước khi hồi xong → **Input Buffer** tự tung ngay frame sẵn sàng.
   - Hạ quái thường `-0.15s`, tinh anh `-3s` hồi Ulti (trần `-16s` / chu kỳ → Ulti thực chiến còn `~22–24s`).
   - Tung chiêu `≤ 0.35s`, không khóa di chuyển hay Dash (trừ `Lôi Bộ` của Volt bản thân nó là 1 cú lướt nhanh bất tử `0.22s`).
4. **Quy tắc bất khả xâm phạm của Boss:**
   - `hitsBoss()` (qua `enemyHitsCircle()`) cho toàn bộ 8 boss.
   - `knockbackForce = 0` lên mọi boss; boss miễn nhiễm kéo (`Reaper C2`), ngắt gồng cứng, choáng, trói; chỉ nhận làm chậm tối đa `25%` tốc độ di chuyển thường.

---

## 4. Đặc Tả Kỹ Năng Chi Tiết 5 Nhân Vật × 3 Chiêu + Combo

- **Công thức sát thương:**  
  `RawDamage = BaseDmg × Hero.damageMult × (1 + passives.might × 0.14) × (1 + meta.edge × 0.06 + meta.crown × 0.05) × Math.pow(Math.max(1, waveDiff.hpMultiplier), 0.85)`
- **Cooldown chuẩn (không bị giảm bởi `haste` hay `hourglass`):**  
  - **Skill 1 (`Q`):** `8s` (Bậc I) / `7.5s` (Bậc II) / `7s` (Bậc III)  
  - **Skill 2 (`E`):** `16s` (Bậc I) / `14.5s` (Bậc II)  
  - **Ultimate (`F`):** `40s` (Bậc I) / `38s` (Bậc II) — *rút tối đa `-16s` từ hạ quái*
- **Trần bảo vệ cân bằng:**  
  - Tổng khiên tối đa trên người chơi: **`40% maxHp`** (từ mọi nguồn cộng lại)  
  - Hồi máu từ 1 lần tung chiêu: tối đa **`12% maxHp`**  
  - Sát thương tối đa lên 1 con Boss trong 1 lần tung chiêu: **C1 = `3%`**, **C2 = `5%`**, **Ulti = `12%` `boss.maxHp`**

### Bảng thông số 15 chiêu

| Hero | Skill 1 (`Q`) | Skill 2 (`E`) | Ultimate (`F`) | COMBO (`"COMBO!"`) |
| :--- | :--- | :--- | :--- | :--- |
| **1. VOLT**<br>*(Kiếm Sĩ Lôi Ảnh)* | **Trảm Lôi** *(Volt Crescent)*<br>Chém cung trước mặt (ưu tiên hướng mục tiêu gần/boss) góc `100° / 120° / 140°`, tầm `155 / 170 / 185px`, ST `55 / 75 / 100`. Gắn dấu **Tích Điện** (`4.5s`). | **Lôi Bộ** *(Thunder Step)*<br>Lướt điện xuyên `220 / 260px` theo hướng chọn/di chuyển, **bất tử `0.22s`** khi đang lướt, ST `90 / 130` trên đường lướt + vệt tàn ảnh sét. | **Thiên Lôi Giáng** *(Stormfall)*<br>Giáng `8 / 10` tia sét trong `2.5s` xuống cụm quái đông nhất & boss, mỗi tia ST `120 / 160`, R `85px` (cảnh báo nhanh `0.15s`, không che chiêu boss). | **Lôi Bộ (`C2`)** lướt trúng quái có **Tích Điện (`C1`)** → nổ sét lan R `120px` (`+60%` ST) và **hoàn `3s` hồi Chiêu 1**. |
| **2. PALADIN**<br>*(Kỵ Sĩ Thiết Giáp)* | **Thiết Phán** *(Iron Verdict)*<br>Đập khiên hình nón `120°` phía trước, tầm `135 / 150 / 165px`, ST `50 / 70 / 95`, đẩy lùi quái thường và **ngắt ngay `aiState === 'windup'`** của quái thường/tinh anh. Gắn dấu **Phán Xét** (`4.5s`). | **Thánh Địa** *(Consecrated Ground)*<br>Trải vùng thánh ấn R `145 / 165px` tồn tại `5s`: giảm `25 / 30%` ST nhận khi đứng trong vùng, gây `25 / 35` ST mỗi `0.5s`, hồi tổng `6 / 8%` maxHP chia đều theo tick. | **Thành Lũy Cuối Cùng** *(Last Bastion)*<br>Nhận khiên `30 / 40%` maxHP (`6s`, cap 40%) + phóng `2` sóng thánh quang R `320px` cách nhau `0.35s`, mỗi sóng ST `180 / 240`, đẩy lùi quái thường (boss chậm `25%` trong `1.5s`). | Quái mang **Phán Xét (`C1`)** đứng trong **Thánh Địa (`C2`)** chịu **`+40%` ST** và chậm `20%` (boss chậm `15%`). |
| **3. RANGER**<br>*(Xạ Thủ Rừng Rậm)* | **Mưa Tên Gai** *(Thorn Volley)*<br>Bắn quạt `3 / 5 / 7` tên gai (ưu tiên boss > tinh anh > gần nhất), ST `38 / 44 / 50`/tên, xuyên `2 / 3 / 4` mục tiêu. | **Bẫy Rễ Gai** *(Briar Snare)*<br>Đặt vùng rễ gai R `125 / 145px` tại cụm quái đông nhất (`4.5s`): chậm `50%` (boss `25%`), gây `22 / 32` ST mỗi `0.5s`. Gắn **Quấn Rễ** (`5s`, giữ `1.5s` sau khi rời bẫy). | **Cuộc Săn Hoang Dã** *(Wild Hunt)*<br>Đánh dấu `3 / 4` mục tiêu nguy hiểm, gọi `5` đợt mưa tên vàng-lục trong `2.5s`, mỗi đợt ST `85 / 115`, R `95px` (`+25%` ST nếu mục tiêu có Quấn Rễ). | Tên **C1** trúng mục tiêu đang có **Quấn Rễ (`C2`)** → **`+50%` ST** và **bắn văng `2` gai phụ** quanh bán kính `90px`. |
| **4. PYRO**<br>*(Vệ Binh Tro Tàn)* | **Quạt Hỏa** *(Cinder Fan)*<br>Phun lửa hình quạt `95° / 105° / 115°`, tầm `145 / 160 / 175px`, ST `48 / 68 / 90`, gắn cháy `burnTimer = 3.5s` (dùng chung cháy với vũ khí `arc`). | **Giáp Nham Hỏa** *(Molten Aegis)*<br>Nhận khiên `20 / 25%` maxHP (`6s`, cap 40%), đốt quái áp sát trong `90px` gây `30 / 45` ST mỗi `0.5s`. | **Hỏa Ngục Phun Trào** *(Inferno Eruption)*<br>`3` đợt dung nham mở rộng quanh người R `145 / 225 / 305px` (vòng báo `0.25s`), mỗi đợt ST `145 / 195` + cháy `3s` + giảm `20%` ST nhận trong `2.5s`. | Khoảnh khắc bật **Giáp Nham Hỏa (`C2`)** làm nổ mọi quái đang **Cháy (`C1`/burn)** quanh `260px`, gây `75 / 105` ST và làm mới cháy. |
| **5. REAPER**<br>*(Huyết Tu Sĩ)* | **Huyết Ấn** *(Blood Sigil)*<br>Đánh dấu `1 / 2 / 3` mục tiêu ưu tiên (`6s`), gây `12 / 16 / 20` ST mỗi `0.5s`, tăng **`+15 / 20 / 25%` mọi sát thương mục tiêu nhận vào**. Mục tiêu chết còn ấn → hồi `3%` maxHP. | **Đoạt Hồn** *(Soul Rend)*<br>Kéo mượt quái thường trong R `210 / 240px` về gần trước mặt (không kéo boss) rồi chém R `150px` ST `105 / 145`. Mỗi quái trúng cho `3%` khiên (tối đa `20%` từ C2, tổng 40%). | **Khúc Ai Hồn** *(Requiem of Souls)*<br>`3` lượt bóng tử thần quét chéo ngang vùng nhìn (`1.8s`), mỗi lượt ST `165 / 225`, hồi `2%` maxHP mỗi boss/tinh anh trúng đòn (tối đa `12%`/cast). | **Đoạt Hồn (`C2`)** hoặc **Ulti** trúng mục tiêu có **Huyết Ấn (`C1`)** → **`1.5x` ST**; riêng **C2** **lây Huyết Ấn** sang `2` quái cạnh bên chưa có ấn. |

---

## 5. Đặc Tả UI / UX Toàn Diện (Trong Trận & Ngoài Trận)

### 5.1. Ngôn ngữ hình ảnh & Nghệ thuật (Art Direction)
- **Tuyệt đối tuân thủ phong cách ASHVIGIL:** Đá rêu cổ, đuốc ấm, đồng cổ & sắt rèn (`#080a08`, `#141713`, `#222722`, `#595241`, `#8a5f22`, `#d99b38`, `#f2cf7e`, shield `#7dd3fc`).
- **Cấm:** Neon/cyberpunk, bo tròn viên thuốc quá mềm, emoji làm icon kỹ năng, chớp trắng toàn màn hình khi tung Ulti.
- **15 Icon Pixel-Art:** Tạo component `SkillIcon` vẽ SVG `shapeRendering="crispEdges"` theo lưới `16×16` (hoặc Canvas sprite cache) với đường viền tối `#080a08` và mảng màu đúng tông hero (`accentColor` trong `HEROES`), tách biệt rõ ràng từng chiêu:
  - *Volt:* Lưỡi cung sét / Dáng lướt tia chớp / Mây bão 3 tia sét.
  - *Paladin:* Khiên đập nứt / Vòng thánh ấn chữ thập / Pháo đài phát sáng.
  - *Ranger:* 3 mũi tên gai / Rễ cây quấn xoắn / Mưa tên từ trời.
  - *Pyro:* Quạt lửa 3 luồng / Giáp đá dung nham / Núi lửa phun trào.
  - *Reaper:* Ấn huyết nhỏ giọt / Lưỡi hái xoáy hồn / 3 bóng tử thần.

### 5.2. Thanh Khiên (`playerShield`) trong `src/game/hudBars.ts`
- Mở rộng `HudState` trong `hudBars.ts` và `LiveFrameTelemetry` trong `engine.ts` thêm `shield: number`.
- Bên trong hàm `drawTop()` của `HudBars` (ngay tại khung thanh HP `a = this.frameBox(g, barX, y, barW, box, rim)`):
  - Nếu `shield > 0`, vẽ lớp **thanh phụ màu xanh bạc (`#7dd3fc`, highlight đỉnh `#e0f2fe`)** dài `Math.min(1, shield / maxHp) * a.w` phủ ở mép trên/chồng sáng bán trong suốt lên thanh HP + viền ngoài thanh HP chuyển ánh bạc `#7dd3fc`.
  - Hiển thị số gọn dạng `HP (+SHIELD)` nếu đủ chỗ (hoặc huy hiệu số `+SH` góc phải thanh HP) mà không làm tăng chiều cao `topH` của `HudBars`.

### 5.3. Vị trí & Bố cục `HeroSkillBar.tsx` (PC vs Mobile)
1. **Trên PC (`!showTouchControls`):**
   - Đặt thành hàng ngang ở **đáy giữa màn hình**, nằm ngay trên thanh XP (`bottom: calc(bottomReserve + 10px + env(safe-area-inset-bottom))`).
   - Kích thước: **Chiêu 1 (`46×46px`) — Chiêu 2 (`46×46px`) — Ultimate (`56×56px`, viền vàng `#f2cf7e`)**, khoảng cách `10px`.
   - Hiển thị trên mỗi ô: Icon pixel 16×16, huy hiệu phím tắt góc trên-trái (`Q`, `E`, `F`), vạch/chữ La Mã bậc ở đáy (`I`, `II`, `III`), lớp phủ tối + vòng quạt radial SVG + số giây khi đang hồi, ổ khóa + `Lv.5` / `Lv.7` khi chưa mở.
2. **Trên Mobile (`showTouchControls === true`):**
   - Bám đồng bộ cùng hệ quy chiếu góc dưới phải của `TouchControls` (`bottomReserve`, `env(safe-area-inset-*)`, và tính tới `isRotated()` nếu có).
   - Xếp 3 nút thành **vòng cung phía trên-trái quanh tâm nút Lướt/Chạy** (`bx, by`):
     - **Chiêu 1:** Đường kính **`52px`**, đặt tại góc **`180°`** (bên trái nút Lướt, cách mép nút Lướt tối thiểu `10px`).
     - **Chiêu 2:** Đường kính **`52px`**, đặt tại góc **`135°`** (chéo trên-trái nút Lướt, cách mép C1 và nút Lướt `≥ 8px`).
     - **Ultimate:** Đường kính **`64px`**, viền vàng `#f2cf7e`, đặt tại góc **`90°`** (ngay phía trên nút Lướt, cách mép trên nút Lướt `≥ 10px`, đảm bảo luôn nằm dưới `Minimap` và `hud-compact-stats` ngay cả trên màn `640×360`).
   - **Đa chạm (Multi-touch) bắt buộc:**
     - Container ngoài của `HeroSkillBar` đặt `pointer-events-none`.
     - Riêng 3 nút đặt `pointer-events-auto`, `touch-action: none`, `user-select: none`, xử lý kích hoạt ở `onPointerDown` kèm `e.preventDefault(); e.stopPropagation();` để **bấm được đồng thời trong khi ngón tay trái đang giữ Joystick** của `TouchControls` mà không cướp pointer hay làm rơi Joystick.

### 5.4. Phản hồi Trạng thái, Thông báo Mở khóa & Chữ `"COMBO!"`
- **Thông báo mở khóa (`Skill Unlock Banner`) & Tên chiêu Ulti:**
  - Tuyệt đối **không đặt sát mép trên giữa** (tránh đè `BossHealthBar`).
  - Đặt ở vị trí an toàn: **`bottom` phía trên `HeroSkillBar` (PC)** hoặc **`top: 22%` căn giữa màn hình (dưới `BossHealthBar`)**, `pointer-events: none`, hiển thị `1.5s` rồi mờ dần.
- **Trạng thái nút:**
  - *Sẵn sàng:* Viền đồng/vàng sáng nhẹ ổn định (không nhấp nháy gắt).
  - *Vừa hồi xong:* Lóe ánh vàng 1 lần (`0.35s`) + tiếng `"ting"` nhỏ.
  - *Bấm khi còn CD (`> 0.3s`):* Nút rung ngang nhẹ (`±3px`, `0.18s`), không phát âm thanh lỗi khó chịu.
  - *Đang giữ Input Buffer (`≤ 0.3s`):* Viền sáng nhanh báo đã nhận lệnh.
- **Chữ `"COMBO!"` trên Canvas2D:** Dùng chung pool `damageTexts` với màu vàng rực viền đen (`#ffd24a` / `#ff9c4a`), cỡ chữ nhỉnh hơn sát thương thường 1 chút để đọc rõ giữa đám đông.

### 5.5. UI Ngoài Trận (Out-of-Combat UI — Giữ nguyên thẩm mỹ cũ, bổ sung đúng chỗ)
1. **Màn Chọn Nhân Vật (`TitleScreen.tsx` → `step-deploy`):**
   - Giữ nguyên carousel nhân vật, nền, logo và nút Start. Ngay trong vùng thông tin hero đang chọn (`focusedHeroText`), thêm một hàng gọn **3 ô icon kỹ năng nhỏ (`28×28px`)** + tên & tóm tắt 1 dòng khi chạm/hover/chọn.
2. **Màn Tạm Dừng (`PauseModal` trong `Modals.tsx`):**
   - Thêm dòng hướng dẫn phím tắt **`Q / E / F`** (Chiêu 1 / Chiêu 2 / Ultimate) vào khung chú thích điều khiển hiện có.
3. **Sổ Tay Chiến Trường (`HandbookModal` trong `Modals.tsx`):**
   - Thêm section/tab **Kỹ Năng Anh Hùng** liệt kê 5 hero × 3 chiêu + mô tả Combo + mốc Lv mở khóa (dùng cùng `forge-socket-card` & `icon-recess`, song ngữ VI/EN).
4. **Bảng Tổng Kết (`GameOverModal` trong `Modals.tsx`):**
   - Bổ sung 1 dòng gọn *"Kỹ năng Anh hùng / Hero Skills"* hiển thị tổng sát thương kỹ năng gây ra trong trận ngay dưới danh sách vũ khí.

---

## 6. Bảng Tổng Hợp Quy Trình Làm Việc Chuẩn Kỹ Sư Game

| Giai đoạn | Mục tiêu cốt lõi | File tác động chính | Tiêu chí nghiệm thu (Definition of Done) | Cổng kiểm soát (Gate Check) |
| :--- | :--- | :--- | :--- | :--- |
| **0. Pre-flight** | Khóa baseline `92f812b` | Không sửa code | Xác nhận repo đang mở có đủ `bossMoi.js`, `bossBar.js`, `bossSkills.js`, `heroSkills.ts` (0B). | `npm test && npm run lint` PASS 100%. |
| **1. Đợt 1**<br>*(Core + 2 Hero)* | Dựng khung kỹ năng, Player Shield, HUD PC/Mobile cơ bản, Audio, Test + **Volt & Paladin** | `heroSkills.ts`, `types.ts`, `engine.ts`, `hudBars.ts`, `HeroSkillBar.tsx`, `GameHud.tsx`, `App.tsx`, `audio.ts`, `i18n.ts`, `package.json`, `heroSkills.test.ts` | - Volt & Paladin đủ 3 chiêu + Combo mượt.<br>- 3 hero còn lại ẩn thanh kỹ năng.<br>- Đủ unit test mở khóa, CD độc lập, giảm CD Ulti max 16s, cap khiên 40%, cap boss 3/5/12%, pause/endless. | `npm test`, `npm run lint`, `npm run build` PASS; test nhanh Volt & Paladin không lỗi console. |
| **2. Đợt 2**<br>*(3 Hero còn lại)* | Hoàn thiện **Ranger, Pyro, Reaper** + Combo & SFX riêng | `heroSkills.ts`, `engine.ts`, `HeroSkillBar.tsx`, `audio.ts`, `i18n.ts`, `heroSkills.test.ts` | - Cả 5 hero có đủ 15 chiêu, icon pixel 16×16 riêng, âm thanh riêng, song ngữ VI/EN.<br>- Ranger Quấn Rễ + gai phụ hoạt động chuẩn; Pyro dùng chung `burnTimer`. | `npm test`, `npm run lint`, `npm run build` PASS; test tay cả 5 hero. |
| **3. Đợt 3**<br>*(Cân bằng 8 Boss)* | Kiểm định DPS, cap boss, đo mốc đạt Lv7 ở Standard, Endless & Campaign | `heroSkills.ts`, `heroSkills.test.ts` | - Đo được thời điểm đạt Lv7 (Standard Medium) `≤ 120s`.<br>- Không chiêu nào đẩy lùi/trói cứng/one-shot 8 boss.<br>- Giữ 60 FPS khi 100+ quái. | Chốt bảng số liệu cuối; không sửa công thức XP/vũ khí/boss. |
| **4. Đợt 4**<br>*(UI Polish)* | Hoàn thiện UI Ngoài trận & Chi tiết `HudBars` shield / Banner | `hudBars.ts`, `HeroSkillBar.tsx`, `TitleScreen.tsx`, `Modals.tsx`, `i18n.ts` | - Deploy hiện 3 chiêu hero; Handbook có mục Kỹ năng; Pause có Q/E/F; GameOver có dòng ST kỹ năng.<br>- Banner không đè BossHealthBar. | `npm run lint`, `npm run build`, `npm test` PASS; không vỡ layout cũ. |
| **5. Đợt 5**<br>*(QA Đa Thiết Bị)* | Kiểm thử trình duyệt thật trên PC & Mobile Touch (`?touch=1`) | Không sửa logic (chỉ fix nếu phát hiện bug layout) | - Kiểm tra `1280x800`, `640x360`, `844x390`, `932x430`: không đè Minimap/XP/Pause/Dash/BossBar.<br>- Giữ Joystick trái + bấm skill phải đa chạm mượt. | Pass toàn bộ checklist Playwright / Browser QA, 0 lỗi console. |

---

## 7. Bộ Prompt Chia Nhỏ Chuẩn Thực Thi (5 Đợt)

> **Quy tắc vận hành:** Mỗi lần chỉ copy-paste **duy nhất 1 Prompt** dưới đây. Chờ AI làm xong và qua *Gate Check* ở Bảng 6 rồi mới gửi Prompt kế tiếp.

### Prompt Đợt 1 — Khung Kỹ Năng Lõi, Shield, HUD PC/Mobile & Volt + Paladin

```text
ASHVIGIL — TRIỂN KHAI HỆ THỐNG 3 KỸ NĂNG CHỦ ĐỘNG (ĐỢT 1/5)

MỤC TIÊU ĐỢT 1:
Xây dựng kiến trúc lõi hệ thống 3 kỹ năng chủ động (không tốn năng lượng, tách biệt hoàn toàn với Stamina Dash/Sprint), lớp khiên người chơi trên HudBars, thanh kỹ năng HeroSkillBar (PC & Mobile), âm thanh, song ngữ VI/EN, unit test, và hoàn thiện 2 nhân vật: VOLT và PALADIN. (Ở đợt 1, ẩn HeroSkillBar khi chọn Ranger, Pyro, Reaper).

1. ĐỌC CODE TRƯỚC & KHÓA PHẠM VI:
- Đọc kỹ trước khi sửa: src/game/types.ts, src/game/rules.ts, src/game/engine.ts, src/game/bossSkills.js, src/game/hudBars.ts, src/game/touchControls.ts, src/game/audio.ts, src/game/i18n.ts, src/components/GameHud.tsx, src/components/BossHealthBar.tsx, src/App.tsx, package.json.
- File src/game/heroSkills.ts đang tồn tại dạng 0 byte — viết toàn bộ cấu hình và hàm thuần vào file này.
- TUYỆT ĐỐI KHÔNG sửa: bossBar.js, bossMoi.js, bossCu.js, bossSkills.js, sprite gốc nhân vật, chiêu/thời điểm boss xuất hiện, công thức XP, vũ khí, bùa, dữ liệu lưu localStorage, TitleScreen, LoadingOverlay.
- KHÔNG viết lại toàn bộ engine.ts, KHÔNG thêm thư viện npm ngoài, KHÔNG dùng emoji làm icon.

2. MỞ KHÓA & HỒI CHIÊU (Cấu hình tại src/game/heroSkills.ts):
- Tự động mở khóa theo level hiện có (không bật bảng chọn, không dừng trận):
  Lv1: Chiêu 1 Bậc I | Lv3: Chiêu 1 Bậc II | Lv5: Chiêu 1 Bậc III + Mở Chiêu 2 Bậc I
  Lv6: Chiêu 2 Bậc II | Lv7: Mở Ultimate Bậc I | Lv9: Ultimate Bậc II.
- Khi mở khóa/thăng bậc: chiêu mới mở SẴN SÀNG ngay (0s CD), phát âm thanh mở khóa, lóe nút và hiện thông báo ngắn 1.5s đặt ở phía trên HeroSkillBar (hoặc dưới BossHealthBar, tuyệt đối không đè lên BossHealthBar).
- Thời gian hồi độc lập (Haste và Hourglass không làm giảm CD):
  Chiêu 1: 8 / 7.5 / 7s | Chiêu 2: 16 / 14.5s | Ultimate: 40 / 38s.
- Hạ quái giảm hồi Ultimate: quái thường -0.15s, tinh anh -3s (trần giảm tối đa 16s trong 1 chu kỳ hồi Ulti).
- Input Buffer 0.3s: bấm sớm tối đa 0.3s trước khi hồi xong thì ghi nhớ và tự tung ngay khi đủ. Bấm khi còn > 0.3s: nút rung nhẹ, hiện số giây, không phát âm thanh khó chịu. Hồi xong: lóe vàng 1 lần + tiếng "ting" nhỏ.
- Pause / LevelUp / StageClear: dừng đếm hồi chiêu. Qua màn Viễn Chinh & Continue Endless: giữ nguyên rank và CD. Trận mới / Restart: reset sạch.
- Thời gian thực thi tung chiêu <= 0.35s, nhân vật vẫn di chuyển và Dash được.

3. TÍCH HỢP ENGINE, PLAYER SHIELD & SÁT THƯƠNG BOSS:
- Mở rộng damageEnemy() thêm tùy chọn cho kỹ năng (giữ critChance hero, giữ shield quái, XP, vàng, killStreak, fang heal; KHÔNG cộng nhầm vào weapon.damageDealt, KHÔNG kích nhầm synergy vũ khí).
- Kiểm tra va chạm vùng/tia với quái & cả 8 boss qua enemyHitsCircle() (hitsBoss() trong bossSkills.js đã hỗ trợ đủ cả 8 boss).
- Công thức sát thương = baseDmg * hero.damageMult * (1 + passives.might * 0.14) * (1 + meta.edge * 0.06 + meta.crown * 0.05) * Math.pow(Math.max(1, waveDiff.hpMultiplier), 0.85).
- TRẦN SÁT THƯƠNG BOSS (theo mỗi lần tung chiêu lên cùng 1 con boss, kể cả chiêu nhiều hit): Chiêu 1 = 3%, Chiêu 2 = 5%, Ultimate = 12% boss.maxHp.
- KHỐNG CHẾ BOSS: Truyền knockbackForce = 0 khi đánh boss; boss không choáng/trói/đẩy lùi, chỉ bị chậm tối đa 25% tốc độ di chuyển thường.
- PLAYER SHIELD: Thêm playerShield vào engine & LiveFrameTelemetry/HudState. Trần tổng khiên = 40% maxHp (không cộng dồn vượt mức). Trong damagePlayer(), trừ playerShield trước hp (vẫn áp dụng giảm sát thương và invulnTimer). Vẽ thanh khiên màu xanh bạc (#7dd3fc) trực tiếp trên thanh HP của HudBars.ts (Canvas2D).
- HỒI MÁU KỸ NĂNG: Tối đa 12% maxHp mỗi lần tung chiêu.

4. CHI TIẾT 2 NHÂN VẬT ĐỢT 1 (tự chọn mục tiêu ưu tiên boss > tinh anh > gần nhất, fallback hướng di chuyển cuối):
- VOLT (Kiếm Sĩ Lôi Ảnh):
  + C1 [Trảm Lôi]: Chém cung phía trước góc 100°/120°/140°, tầm 155/170/185px, ST 55/75/100. Gắn dấu [Tích Điện] 4.5s.
  + C2 [Lôi Bộ]: Lướt điện xuyên 220/260px, bất tử 0.22s khi đang lướt, ST 90/130 trên đường lướt. COMBO: chạm quái có dấu [Tích Điện] nổ sét lan R 120px (+60% ST), hiện "COMBO!" và hoàn 3s hồi Chiêu 1.
  + Ulti [Thiên Lôi Giáng]: Giáng 8/10 tia sét trong 2.5s xuống cụm quái đông nhất & boss, mỗi tia ST 120/160, R 85px (hitstop 0.08s, rung màn hình theo cài đặt, không chớp trắng toàn màn hình).
- PALADIN (Kỵ Sĩ Thiết Giáp):
  + C1 [Thiết Phán]: Đập khiên nón 120° phía trước, tầm 135/150/165px, ST 50/70/95, đẩy lùi quái thường và ngắt ngay aiState === 'windup' của quái thường/tinh anh. Gắn dấu [Phán Xét] 4.5s.
  + C2 [Thánh Địa]: Vùng R 145/165px tại chân trong 5s: giảm 25/30% ST nhận vào khi đứng trong vùng, gây ST 25/35 mỗi 0.5s, hồi tổng 6/8% maxHp chia đều theo tick. COMBO: quái mang [Phán Xét] trong vùng nhận +40% ST và chậm 20% (boss 15%), hiện "COMBO!".
  + Ulti [Thành Lũy Cuối Cùng]: Tạo khiên 30/40% maxHP trong 6s (cap 40%) và phóng 2 sóng thánh quang R 320px cách 0.35s, mỗi sóng ST 180/240, đẩy lùi quái thường (boss chậm 25% trong 1.5s).

5. ĐIỀU KHIỂN, HUD & TEST:
- PC: Q = Chiêu 1, E = Chiêu 2, F = Ultimate (chỉ nhận !e.repeat khi state === 'playing', giữ nguyên phím cũ). Đặt HeroSkillBar ngang giữa-dưới ngay trên thanh XP (bottomReserve + 10px), kích thước 46/46/56px, icon pixel SVG 16x16 viền đồng cổ (#141713 / #595241 / #d99b38 / #f2cf7e).
- Mobile (showTouchControls): Xếp 3 nút vòng cung quanh tâm nút Lướt ở góc dưới phải (C1 52px góc 180°, C2 52px góc 135°, Ulti 64px viền vàng góc 90°, cách nhau >= 8px), dùng pointerdown + touch-action: none + stopPropagation() để bấm song song khi đang giữ Joystick trái, bám bottomReserve & safe-area, không đè Minimap/XP/Pause/hud-compact-stats.
- Tạo src/game/heroSkills.test.ts test đủ: mốc mở khóa, CD độc lập không âm, trần giảm hồi Ulti 16s, khóa không dùng được, pause không giảm CD, giữ/reset theo Campaign/Endless/NewRun, trần khiên 40%, trần ST boss 3%/5%/12%.
- Cập nhật "test" trong package.json để chạy cả rules.test.ts và heroSkills.test.ts.
- Chạy npm test, npm run lint, npm run build và báo cáo kết quả thật + danh sách file tạo/sửa. Dừng sau Đợt 1 chờ lệnh Đợt 2.
```

---

### Prompt Đợt 2 — Hoàn Thiện 3 Hero Còn Lại (Ranger, Pyro, Reaper)

```text
ASHVIGIL — TRIỂN KHAI 3 NHÂN VẬT CÒN LẠI (ĐỢT 2/5)

Thực hiện tiếp Đợt 2 trên nền kiến trúc Đợt 1 đã có. Bật HeroSkillBar cho cả 5 nhân vật và cài đặt đầy đủ 3 chiêu + Combo + icon pixel SVG 16x16 + hiệu ứng chiến đấu + âm thanh Web Audio riêng + bản dịch VI/EN cho RANGER, PYRO, REAPER. Giữ nguyên Volt, Paladin và toàn bộ phạm vi bảo vệ của Đợt 1.

1. RANGER (Xạ Thủ Rừng Rậm — Tầm xa, kiểm soát):
- C1 [Mưa Tên Gai]: Bắn quạt 3/5/7 mũi tên gai (ưu tiên boss > tinh anh > gần nhất), mỗi tên ST 38/44/50, xuyên 2/3/4 mục tiêu.
- C2 [Bẫy Rễ Gai]: Đặt vùng rễ gai R 125/145px tại cụm quái đông nhất (hoặc quanh boss nếu gần) tồn tại 4.5s: chậm 50% quái thường (boss chậm tối đa 25%), gây ST 22/32 mỗi 0.5s. Gắn dấu [Quấn Rễ] 5s (duy trì 1.5s sau khi rời vùng bẫy).
- COMBO Ranger: Tên C1 trúng mục tiêu đang có [Quấn Rễ] gây +50% sát thương, hiện "COMBO!" và bắn văng 2 gai phụ vào các mục tiêu quanh bán kính 90px.
- Ulti [Cuộc Săn Hoang Dã]: Đánh dấu 3/4 mục tiêu nguy hiểm nhất, gọi 5 đợt mưa tên vàng-lục trong 2.5s tại vị trí mục tiêu (mỗi đợt ST 85/115, R 95px; thêm +25% ST nếu mục tiêu đang có [Quấn Rễ]).

2. PYRO (Vệ Binh Tro Tàn — Lửa, giáp phản đòn):
- C1 [Quạt Hỏa]: Phun lửa quạt 95°/105°/115° về hướng mục tiêu/hướng di chuyển, tầm 145/160/175px, ST 48/68/90, gắn cháy burnTimer = 3.5s (dùng chung trạng thái cháy của engine để cộng hưởng với vũ khí Arc).
- C2 [Giáp Nham Hỏa]: Tạo khiên 20/25% maxHP trong 6s (tuân trần tổng khiên 40%), đốt quái áp sát trong 90px gây ST 30/45 mỗi 0.5s.
- COMBO Pyro: Khoảnh khắc bật C2 làm nổ mọi quái đang cháy quanh 260px, gây ST 75/105, làm mới thời gian cháy và hiện "COMBO!".
- Ulti [Hỏa Ngục Phun Trào]: 3 đợt dung nham mở rộng quanh người (R 145 / 225 / 305px), có vòng báo mờ 0.25s không che cảnh báo boss, mỗi đợt ST 145/195 + cháy 3s + giảm 20% ST nhận vào trong 2.5s.

3. REAPER (Huyết Tu Sĩ — Dấu ấn, hút máu, kéo quái):
- C1 [Huyết Ấn]: Đánh dấu 1/2/3 mục tiêu ưu tiên cao nhất trong 6s, gây ST 12/16/20 mỗi 0.5s và tăng +15/20/25% mọi sát thương mục tiêu đó nhận vào (áp dụng trong damageEnemy()). Mục tiêu chết khi còn ấn hồi 3% maxHP (tuân trần hồi máu 12%).
- C2 [Đoạt Hồn]: Kéo mượt quái thường trong R 210/240px về gần trước mặt (không kéo boss) rồi chém R 150px ST 105/145. Mỗi quái trúng cho 3% maxHP khiên (tối đa 20% từ C2, tổng mọi nguồn trần 40%).
- COMBO Reaper: C2 trúng mục tiêu mang [Huyết Ấn] gây 1.5x ST, lây [Huyết Ấn] sang tối đa 2 quái gần nhất chưa có ấn và hiện "COMBO!".
- Ulti [Khúc Ai Hồn]: 3 lượt bóng tử thần lướt chéo ngang màn hình trong 1.8s, mỗi lượt ST 165/225; gây 1.5x ST lên mục tiêu có [Huyết Ấn] và hồi 2% maxHP mỗi boss/tinh anh trúng đòn (tối đa 12% mỗi lần cast).

4. KIỂM TRA ĐỢT 2:
- Giới hạn hạt theo pool, không che vùng cảnh báo của 8 boss, giữ 60 FPS khi 100+ quái.
- Bổ sung unit test trong heroSkills.test.ts cho đủ 15 chiêu, Huyết Ấn tăng sát thương, trần hồi máu 12%, và nhất quán key dịch VI/EN trong i18n.ts.
- Chạy npm test, npm run lint, npm run build và báo cáo kết quả thật. Dừng chờ lệnh Đợt 3.
```

---

### Prompt Đợt 3 — Kiểm Định Cân Bằng 5 Hero Với 8 Boss & Nhịp Độ Lv7

```text
ASHVIGIL — KIỂM ĐỊNH CÂN BẰNG 5 HERO VỚI 8 BOSS (ĐỢT 3/5)

Thực hiện kiểm định và tinh chỉnh số liệu trong src/game/heroSkills.ts (không phá cấu trúc engine hay sửa XP/vũ khí/boss).

1. ĐO ĐẠC THỜI ĐIỂM ĐẠT LEVEL 7:
- Viết kiểm tra/mô phỏng headless dựa trên đúng công thức spawn quái, XP gem rơi ra và xpRequiredForLevel() ở chế độ Standard (độ khó Medium) để đo thời điểm trung bình đạt Lv5, Lv7 và Lv9.
- Nếu Lv7 xuất hiện muộn hơn giây 120: báo cáo con số đo được và đề xuất điều chỉnh bảng mốc mở khóa trong heroSkills.ts (ví dụ Lv6 Ulti I / Lv8 Ulti II), KHÔNG tự ý sửa công thức XP trong rules.ts.

2. RÀ SOÁT CÂN BẰNG VỚI 8 BOSS (4 cũ + 4 mới):
- Kiểm tra sát thương thực tế của 15 chiêu khi đối đầu:
  + Standard: treantBoss (s48), crimsonBoss (s88), overlord (s122), boss/Hắc Vương (s152).
  + Campaign & Endless: bangHau, viemMa, docHau, loiVuong.
- Xác minh bằng test:
  + Trần 3% / 5% / 12% maxHP boss hoạt động đúng cho từng lần tung chiêu (kể cả chiêu nhiều hit như Thiên Lôi Giáng, Cuộc Săn Hoang Dã, Hỏa Ngục Phun Trào, Khúc Ai Hồn).
  + Không chiêu nào làm boss bị đẩy lùi, trói cứng hay ngắt kỹ năng boss trong bossSkills.js.
  + Ở Campaign Stage 3–5 và Endless phút 5+, đánh giá hệ số Math.pow(hpMultiplier, 0.85) so với HP quái và DPS vũ khí tiến hóa — tinh chỉnh trong heroSkills.ts nếu cần.
- Chạy lại npm test, npm run lint, npm run build và báo cáo bảng so sánh thông số trước/sau (nếu có chỉnh). Dừng chờ lệnh Đợt 4.
```

---

### Prompt Đợt 4 — Hoàn Thiện UI Ngoài Trận & Độ Tinh Xảo Giao Diện

```text
ASHVIGIL — HOÀN THIỆN UI NGOÀI TRẬN & TINH CHỈNH GIAO DIỆN (ĐỢT 4/5)

Giữ nguyên toàn bộ bố cục chủ đạo, hình nền, logo, CSS forge-panel-gold / forge-socket-card / icon-recess và bảng màu đá rêu – đuốc ấm – đồng cổ (#141713, #595241, #d99b38, #f2cf7e) của ASHVIGIL. Chỉ bổ sung đúng các điểm UI sau để trải nghiệm người chơi liền mạch từ ngoài sảnh vào tới tổng kết trận:

1. MÀN CHỌN TƯỚNG (src/components/TitleScreen.tsx → bước Deploy):
- Không đổi cấu trúc carousel hay thẻ map/mode/difficulty.
- Trong phần thông tin của hero đang chọn (focusedHeroText), thêm dãy 3 ô icon kỹ năng nhỏ (28x28px) kèm tên chiêu + tóm tắt 1 dòng ngắn gọn (chọn/tap/hover từng ô để xem mô tả chiêu 1, chiêu 2, Ultimate và Combo).

2. TẠM DỪNG, SỔ TAY & TỔNG KẾT (src/components/Modals.tsx & src/game/i18n.ts):
- PauseModal: thêm dòng chú thích phím tắt Q / E / F (Chiêu 1 / Chiêu 2 / Ultimate) vào phần hướng dẫn phím hiện có.
- HandbookModal: bổ sung mục/tab "Kỹ năng Anh hùng / Hero Skills" hiển thị 5 hero × 3 chiêu + Combo + mốc level mở khóa (dùng chung style forge-socket-card, song ngữ VI/EN đầy đủ, không đụng tới 8 boss và mục vũ khí/bùa hiện có).
- GameOverModal: hiển thị thêm 1 dòng tổng sát thương từ Kỹ năng Anh hùng (skillDamageDealt) tách riêng ngay dưới bảng sát thương vũ khí.

3. TINH CHỈNH HUD TRONG TRẬN:
- Xác nhận banner mở khóa chiêu & tên chiêu Ulti không bao giờ chạm/đè BossHealthBar.
- Xác nhận thanh khiên xanh bạc (#7dd3fc) trên HudBars.ts hiển thị sắc nét ở cả chế độ thường và compact mobile.
- Chạy npm test, npm run lint, npm run build và liệt kê file đã sửa. Dừng chờ lệnh Đợt 5.
```

---

### Prompt Đợt 5 — Kiểm Thử Trình Duyệt Thực Tế, Responsive & Đa Chạm Mobile (QA)

```text
ASHVIGIL — KIỂM THỬ TRÌNH DUYỆT THỰC TẾ, RESPONSIVE & ĐA CHẠM MOBILE (ĐỢT 5/5)

Kiểm tra trực tiếp ứng dụng đang chạy tại http://localhost:3000 bằng trình duyệt thật (Playwright / browser inspection) trên đủ 4 khung hình chuẩn:
1. 1280x800 (PC)
2. 640x360 (Mobile nhỏ ngang)
3. 844x390 (Mobile phổ thông ngang)
4. 932x430 (Mobile lớn ngang)

HẠNG MỤC KIỂM TRA BẮT BUỘC:
- Chụp ảnh kiểm tra màn hình khi đang chơi với ?touch=1 và khi có Boss xuất hiện (?boss=hacVuong hoặc ?boss=loiVuong): xác nhận 3 nút kỹ năng (52/52/64px) xếp vòng cung quanh nút Lướt ở góc dưới phải KHÔNG đè lên nút Lướt, thanh XP đáy, Minimap, hud-compact-stats, nút Tạm dừng hay BossHealthBar.
- Kiểm tra tương tác đa chạm: giữ con trỏ/ngón tay kéo Joystick ở nửa trái đồng thời bấm các nút kỹ năng bên phải — xác nhận Joystick không bị mất/rơi và chiêu kích hoạt tức thì. Kiểm tra trường hợp isRotated nếu màn hình dọc xoay ngang.
- Kiểm tra bàn phím PC (Q, E, F) ở các trạng thái playing, paused, levelup, stage_clear — xác nhận khi tạm dừng/mở bảng nâng cấp thì không tung chiêu và CD đứng yên hoàn toàn.
- Kiểm tra TitleScreen (Deploy), HandbookModal, PauseModal và GameOverModal ở cả tiếng Việt và tiếng Anh xem có tràn chữ hoặc lỗi layout trên màn nhỏ không.
- Xác nhận 0 lỗi console, FPS ổn định. Chạy chốt npm test, npm run lint, npm run build và báo cáo trung thực mọi kết quả đã quan sát.
```
