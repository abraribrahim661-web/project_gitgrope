---
name: كل احتياجات بيتك.. تصل إلى بابك
colors:
  surface: '#f9f9ff'
  surface-dim: '#d3daef'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f3ff'
  surface-container: '#e9edff'
  surface-container-high: '#e1e8fd'
  surface-container-highest: '#dce2f7'
  on-surface: '#141b2b'
  on-surface-variant: '#3e4942'
  inverse-surface: '#293040'
  inverse-on-surface: '#edf0ff'
  outline: '#6e7a72'
  outline-variant: '#bdcac0'
  surface-tint: '#006c47'
  primary: '#006b46'
  on-primary: '#ffffff'
  primary-container: '#16865b'
  on-primary-container: '#fdfffb'
  inverse-primary: '#77daa8'
  secondary: '#476556'
  on-secondary: '#ffffff'
  secondary-container: '#c6e7d4'
  on-secondary-container: '#4b695a'
  tertiary: '#865100'
  on-tertiary: '#ffffff'
  tertiary-container: '#a86600'
  on-tertiary-container: '#fffeff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#93f6c3'
  primary-fixed-dim: '#77daa8'
  on-primary-fixed: '#002113'
  on-primary-fixed-variant: '#005235'
  secondary-fixed: '#c9ead7'
  secondary-fixed-dim: '#adcebc'
  on-secondary-fixed: '#022015'
  on-secondary-fixed-variant: '#304d3f'
  tertiary-fixed: '#ffdcbb'
  tertiary-fixed-dim: '#ffb869'
  on-tertiary-fixed: '#2b1700'
  on-tertiary-fixed-variant: '#673d00'
  background: '#f9f9ff'
  on-background: '#141b2b'
  surface-variant: '#dce2f7'
typography:
  display-lg:
    fontFamily: IBM Plex Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 48px
  display-lg-mobile:
    fontFamily: IBM Plex Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 38px
  headline-lg:
    fontFamily: IBM Plex Sans
    fontSize: 26px
    fontWeight: '600'
    lineHeight: 36px
  headline-lg-mobile:
    fontFamily: IBM Plex Sans
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: IBM Plex Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  headline-sm:
    fontFamily: IBM Plex Sans
    fontSize: 17px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: IBM Plex Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: IBM Plex Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: IBM Plex Sans
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  label-sm:
    fontFamily: IBM Plex Sans
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-mobile: 0.75rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
  space-2xl: 3rem
---

## Brand & Style

The design system embodies a modern, premium grocery shopping experience tailored for Sana'a (Al-Dairi district). The aesthetic is built on ultra-clean spatial composition, crisp typography, and an approachable yet disciplined tone. It evokes freshness, punctuality, and unwavering operational reliability.

- **Design Movement:** Modern Minimalist with subtle tactile elevation. It rejects chaotic marketplace clutter in favor of generous white space, structured product grids, and surgical typographic contrast.
- **Audience:** Contemporary households, urban professionals, and families in Sana'a seeking verified premium ingredients delivered directly to their doorstep.
- **Emotional Response:** Trust, domestic tranquility, cleanliness, and effortless digital precision.
- **RTL-First Architecture:** The interface flows seamlessly right-to-left, with iconography, hierarchy, and micro-interactions optimized natively for Arabic reading patterns.

## Colors

The color architecture relies on high-purity natural greens paired with crisp architectural whites and muted organic backgrounds.

- **Primary Green (`#16865B`):** Applied to primary actions, interactive elements, active navigation states, and checkout confirmations. Represents botanical vitality and fresh stock.
- **Deep Dark Green (`#1B382B`):** Reserved for high-emphasis containers, footer surfaces, system headers, and key financial metadata to provide anchoring weight.
- **Accent Warm Orange (`#F4A340`):** Strictly restricted to badges, live order tracking alerts, and promotional offer tags. Never used for standard interactive buttons.
- **Neutral Palette:**
  - `Text Primary (#111827)`: Dominant body and numerical typography.
  - `Text Secondary (#4B5563)`: Categorical subtitles, weights, units, and timestamps.
  - `Border Line (#E2EBE5)`: Crisp, low-contrast bounding lines for cards and dividers.
  - `Surface Containers (#F7FAF8, #F0F4F1)`: Subtle alternating row colors, category chip backgrounds, and search field fills.

## Typography

Typography prioritizes Arabic legibility at scale using IBM Plex Sans (Arabic). Numeric values (prices, gram weights, quantities) are displayed with clean tabular figures.

- **Baseline System:** A 4px vertical baseline grid is maintained. Arabic glyph ascenders and descenders receive ample line-height padding to prevent text collision.
- **Hierarchical Rules:**
  - Product names use `headline-sm` with zero letter-spacing.
  - Price tags combine `headline-md` for whole numbers and `body-sm` for the currency label (ر.ي).
  - Categorical headings and section titles utilize `headline-lg` on desktop and scale smoothly down on mobile via `headline-lg-mobile`.

## Layout & Spacing

The layout is built mobile-first, prioritizing one-handed thumb reachability in Sana'a's fast-moving urban commerce context.

- **Grid Systems:**
  - Mobile (360px - 599px): 4-column fluid layout, `gutter-mobile` (12px), `margin-mobile` (16px).
  - Tablet (600px - 1023px): 8-column layout, 16px gutters, 24px margins.
  - Desktop (1024px+): 12-column layout maxed out at 1280px width, centered with 24px gutters and dynamic margins.
- **Rhythm & Touch Targets:** Every interactive touch target maintains a minimum height and width of 48px. Category sliders use horizontal scroll snaps with 12px end-padding to preview off-screen cards.

## Elevation & Depth

Visual hierarchy uses crisp boundaries paired with soft, low-intensity ambient diffusion to avoid dirty-looking shadows against white backgrounds.

- **Level 0 (Flat):** Page canvas (`#FFFFFF`) and content modules resting on `#F7FAF8`.
- **Level 1 (Card Rest):** Outlined with 1px border (`#E2EBE5`), supplemented by a micro-shadow: `0 1px 3px rgba(27, 56, 43, 0.04), 0 1px 2px rgba(27, 56, 43, 0.02)`.
- **Level 2 (Active/Hover):** Lifted state for product selection: `0 8px 20px rgba(22, 134, 91, 0.08)`.
- **Level 3 (Sticky/Navigation):** Floating bottom checkout bars and mobile app bars: `0 -4px 16px rgba(17, 24, 39, 0.05)`.
- **Level 4 (Modals & Sheets):** Backdrop tinted with `rgba(27, 56, 43, 0.4)` and a bottom sheet elevation of `0 -12px 32px rgba(17, 24, 39, 0.12)`.

## Shapes

The interface embraces a refined, modern curvature with an emphasis on soft geometry.

- **Cards & Sheets:** Base containers utilize `rounded-2xl` (1rem / 16px) corners to preserve a welcoming, organic aesthetic.
- **Buttons & Chips:** Interactive controls leverage fully-pill shapes (9999px) for chips and 12px (`rounded-lg`) for primary action buttons to maintain structural solidity.
- **Form Controls:** Text inputs and quantity selectors adhere strictly to 12px corner rounding.

## Components

### Buttons
- **Primary:** Background `#16865B`, text `#FFFFFF`, height 48px, radius 12px. Active feedback triggers scale down to `0.98`.
- **Secondary/Ghost:** Background `#F0F4F1`, text `#16865B`, border 1px solid `#E2EBE5`.
- **Quantity Stepper:** Compact horizontal capsule containing plus, count, and minus icons with `#F7FAF8` background.

### Cards
- **Product Card:** Enclosed in `#FFFFFF` with a 1px `#E2EBE5` border and 16px border-radius. Image aspect ratio 1:1, centered on `#F7FAF8` fill. Contains product name, weight spec, formatted price in Yemeni Rials, and a prominent "+ إضافة" (Add) button.
- **Delivery Area Card:** Dedicated banner for Al-Dairi (الدائري - صنعاء), indicating localized delivery window with an active green pulse indicator.

### Category Chips
Exclusively structured around the 9 validated food categories:
1. الحبوب والمواد الأساسية
2. الزيوت والدهون
3. الألبان ومشتقاتها
4. البقوليات
5. الخضروات
6. الفواكه
7. البهارات وتوابعها
8. المشروبات والإضافات
9. المعلبات والمواد المحفوظة
- Styling: Inactive state uses `#F7FAF8` background, `#4B5563` text, and `#E2EBE5` border. Active state shifts to `#16865B` background with `#FFFFFF` text.

### Form Inputs & Search
- Clear RTL alignment with the search icon anchored on the right. Placeholder text in `#4B5563`. Height 48px, background `#F7FAF8`, focusing to `#FFFFFF` with a 1.5px `#16865B` border ring.

### Payment & Checkout (Digital Wallet Only)
- **No Cash on Delivery:** Cash flows are strictly disabled in UI logic.
- **Jeeb Wallet (محفظة جيب):** Prominently styled dedicated digital payment card with wallet balance display, instant OTP validation state, and verification badges.