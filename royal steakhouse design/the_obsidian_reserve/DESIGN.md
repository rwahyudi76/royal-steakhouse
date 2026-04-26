---
name: The Obsidian Reserve
colors:
  surface: '#121414'
  surface-dim: '#121414'
  surface-bright: '#38393a'
  surface-container-lowest: '#0c0f0f'
  surface-container-low: '#1a1c1c'
  surface-container: '#1e2020'
  surface-container-high: '#282a2b'
  surface-container-highest: '#333535'
  on-surface: '#e2e2e2'
  on-surface-variant: '#c4c7c7'
  inverse-surface: '#e2e2e2'
  inverse-on-surface: '#2f3131'
  outline: '#8e9192'
  outline-variant: '#444748'
  surface-tint: '#c9c6c5'
  primary: '#c9c6c5'
  on-primary: '#313030'
  primary-container: '#0a0a0a'
  on-primary-container: '#7b7979'
  inverse-primary: '#5f5e5e'
  secondary: '#e9c349'
  on-secondary: '#3c2f00'
  secondary-container: '#af8d11'
  on-secondary-container: '#342800'
  tertiary: '#c8c6c5'
  on-tertiary: '#313030'
  tertiary-container: '#0a0a0a'
  on-tertiary-container: '#7a7979'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e5e2e1'
  primary-fixed-dim: '#c9c6c5'
  on-primary-fixed: '#1c1b1b'
  on-primary-fixed-variant: '#474646'
  secondary-fixed: '#ffe088'
  secondary-fixed-dim: '#e9c349'
  on-secondary-fixed: '#241a00'
  on-secondary-fixed-variant: '#574500'
  tertiary-fixed: '#e5e2e1'
  tertiary-fixed-dim: '#c8c6c5'
  on-tertiary-fixed: '#1c1b1b'
  on-tertiary-fixed-variant: '#474746'
  background: '#121414'
  on-background: '#e2e2e2'
  surface-variant: '#333535'
typography:
  h1:
    fontFamily: Noto Serif
    fontSize: 4.5rem
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  h2:
    fontFamily: Noto Serif
    fontSize: 3rem
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  h3:
    fontFamily: Noto Serif
    fontSize: 2rem
    fontWeight: '500'
    lineHeight: '1.3'
    letterSpacing: '0'
  body-lg:
    fontFamily: Epilogue
    fontSize: 1.125rem
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: 0.01em
  body-md:
    fontFamily: Epilogue
    fontSize: 1rem
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: '0'
  label-caps:
    fontFamily: Epilogue
    fontSize: 0.75rem
    fontWeight: '600'
    lineHeight: '1'
    letterSpacing: 0.15em
spacing:
  unit: 8px
  container-max: 1280px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 64px
  section-padding: 120px
---

## Brand & Style

The design system is rooted in the "New Noir" aesthetic—a fusion of modern minimalism and classic high-end luxury. It targets a discerning clientele who values exclusivity and craftsmanship. The interface serves as a dark, quiet stage for high-contrast food photography, allowing the vibrant textures of a medium-rare steak or the amber glow of aged scotch to become the primary focal points.

The style is characterized by "Obsidian Minimalism," utilizing deep blacks to create a sense of infinite depth. It rejects traditional bright lighting in favor of moody, directional shadows and subtle metallic accents. The user experience should feel like a private concierge service: quiet, efficient, and deeply sophisticated.

## Colors

The color palette is strictly curated to evoke the atmosphere of a dimly lit, high-end steakhouse. 

- **Primary (Deep Black):** Used for the core background and base surfaces to establish a moody foundation.
- **Secondary (Elegant Gold):** Reserved for interactive elements, highlights, and critical branding signals. Use sparingly to maintain its perceived value.
- **Surface (Charcoal):** A slightly lighter black (#1A1A1A) used to differentiate cards and elevated layers.
- **Text (Off-White/Gold):** Body text utilizes a soft off-white to reduce eye strain against the black background, while headlines can occasionally adopt a gold tint for dramatic emphasis.

## Typography

The typography in this design system creates a rhythmic tension between old-world tradition and modern precision. 

**Noto Serif** is used for headlines, providing the high-contrast elegance required for a premium brand. It should be typeset with tight leading and slight negative letter-spacing for large display sizes to create an editorial, magazine-like feel.

**Epilogue** serves as the functional workhorse. Its geometric yet contemporary structure provides a clean counterpoint to the serif. For labels and navigation, use Epilogue in all-caps with generous letter-spacing to mimic the look of high-end watch face engravings or luxury menu footers.

## Layout & Spacing

This design system utilizes a **fixed-center grid** for desktop and a **fluid grid** for mobile devices. The philosophy is "Generous Black Space"—using empty areas to frame content and signify luxury.

- **Grid:** A 12-column grid with 24px gutters.
- **Vertical Rhythm:** A strict 8px baseline grid to ensure all components and text blocks align harmoniously.
- **Section Breaks:** Large vertical gaps (120px+) between sections to allow the user to breathe and focus on one "course" of information at a time.
- **Photography:** Images should be full-bleed or occupy a minimum of 6 columns to emphasize the gourmet quality of the food.

## Elevation & Depth

In a dark UI, traditional shadows are often invisible. This design system uses **Tonal Layering** and **Gold Outlines** to communicate depth.

- **Base Level:** Deep Black (#0A0A0A).
- **Elevated Level (Cards):** Surface Charcoal (#1A1A1A).
- **Definition:** Instead of shadows, use 1px solid borders. For standard cards, use a very low-opacity white (5-10% alpha). For featured or active items, use a subtle Gold (#D4AF37) border.
- **Glassmorphism:** Use sparingly for navigation overlays. Apply a high-density background blur (20px+) with a 20% opacity Charcoal fill to maintain the moody atmosphere without losing readability.

## Shapes

The design system adopts a **Sharp (0px)** corner radius. This decision reinforces the "Premium/Modern" tone, moving away from the playfulness of rounded corners toward a more architectural and bespoke aesthetic. 

Every element—from buttons to card containers and images—must maintain 90-degree angles. This creates a rigorous, structured look that mirrors the precision of a high-end kitchen and the sharp lines of fine tailoring.

## Components

### Buttons
- **Primary:** Solid Gold background with Deep Black text. All-caps Epilogue typography. No rounded corners.
- **Secondary:** Transparent background with a 1px Gold border. Text is Gold.
- **Ghost:** Transparent background with Off-White text. Subtle gold underline on hover.

### Cards
- Used for menu items and event listings. 
- Background: Surface Charcoal (#1A1A1A). 
- Border: 1px subtle Charcoal for inactive, 1px Gold for featured.
- Image: Top-aligned, sharp-edged, high-contrast photography.

### Input Fields
- Underline-only style (Bottom border: 1px Soft Grey). 
- Focus state: Bottom border transitions to Gold.
- Label: Small-caps Epilogue positioned above the line.

### Menu Lists
- Classic typography-driven layout. 
- Item name (Serif) on the left, Price (Sans-Serif) on the right. 
- A subtle dotted leader line connecting the two in low-opacity Gold.

### Additional Components
- **The Reservation Bar:** A persistent, minimal bar at the bottom of the screen in Deep Black with a single prominent "Book a Table" Gold button.
- **Photography Overlays:** Subtle vignettes applied to all image containers to ensure they bleed naturally into the Deep Black background.