# Smart Cart (Separated Frontend)

This project splits the single-file `Smart-Cart- -.html` frontend into clean, modular folders for styles, data, core logic, and individual screens. No build step is required — open `index.html` directly in any browser.

## Folder Structure

```text
smart_cart_web/
├── index.html                 # App shell linking CSS, data, core JS, and screens
├── css/
│   ├── variables.css          # Theme colors and shadow tokens
│   ├── base.css               # Base reset, buttons, typography, focus styles
│   ├── layout.css             # Topbar, sidebar, main layout, mobile nav, toast, floating AI button
│   ├── components.css         # Cards, categories, panels, lists, forms, pills, empty states
│   ├── screens.css            # Hero, chat, quick overlay, tracking, notifications, profile styles
│   └── responsive.css         # Tablet and mobile breakpoints
├── data/
│   ├── icons.js               # All SVG icon strings
│   ├── navigation.js          # Sidebar and mobile nav menu definitions
│   ├── categories.js          # Grocery categories and images
│   ├── products.js            # Product catalogue items
│   ├── productPhotos.js       # Product photo IDs and URL builder
│   ├── orderConfig.js         # Delivery fee config, order stages, slots, payment methods
│   ├── notifications.js       # Default notification seed data
│   ├── assistantData.js       # Assistant welcome message, limit, and product aliases
│   └── profileData.js         # Profile quick links and preference toggles
├── js/
│   ├── utils.js               # esc(), money(), initials(), toast()
│   ├── state.js               # Shared appState and localStorage persistence
│   ├── components.js          # Reusable HTML builders (productCard, categoryCard, navs)
│   ├── router.js              # Screen switching (showPage)
│   ├── assistantEngine.js     # Intent matching and assistant reply logic
│   ├── quickAssistant.js      # Floating quick assistant overlay
│   └── app.js                 # Shell mounting, screen mounting, event binding, startup
└── screens/
    ├── home.js                # Home screen
    ├── search.js              # Explore / Search screen
    ├── assistant.js           # Full AI Assistant screen
    ├── cart.js                # Shopping Cart screen & cart actions
    ├── checkout.js            # Checkout screen & placeOrder()
    ├── tracking.js            # Order Tracking screen & advanceOrder()
    ├── orders.js              # Order History screen & reorder()
    ├── notifications.js       # Notifications screen & markRead()
    └── profile.js             # Profile screen & editAddress()
```

## Notes
- Works directly by double-clicking `index.html` (no `file://` CORS issues).
- Uses the same `localStorage` key (`smartCartPreview`) so saved cart, orders, notifications, and chat history persist seamlessly.
- Original file `Smart-Cart- -.html` was left untouched.
