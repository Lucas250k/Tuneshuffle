# Music Player App Design Guidelines

## Design Approach
**Reference-Based Approach** drawing inspiration from Spotify's sophisticated player interface and Apple Music's clean aesthetics. The app will feature a dark-themed, immersive music experience with emphasis on visual hierarchy and smooth interactions.

## Core Design Elements

### Typography
- **Primary Font**: Inter or DM Sans via Google Fonts
- **Headings**: 
  - App title/logo: 2xl-3xl, bold (700)
  - Section headers: xl-2xl, semibold (600)
  - Song titles: base-lg, medium (500)
- **Body Text**: sm-base, regular (400)
- **Metadata** (artist, duration): xs-sm, regular (400) with reduced opacity

### Layout System
**Spacing Units**: Tailwind units of 2, 4, 6, 8, 12, 16, 24
- Component padding: p-4 to p-6
- Section spacing: space-y-4 to space-y-8
- Grid gaps: gap-4 to gap-6
- Margins: m-2, m-4, m-8

**Structure**:
- Sidebar navigation (w-64) for Playlists, Library, Wrapped
- Main content area with max-w-7xl container
- Fixed bottom player bar (h-20 to h-24)
- Two-column layout for larger sections (grid-cols-2 lg:grid-cols-2)

### Component Library

**Navigation Sidebar**:
- Fixed left sidebar with app logo at top
- Menu items: Home, Playlists, Library, Wrapped
- Active state with accent indicator bar
- Playlist list below with scroll overflow

**Audio Player (Bottom Bar)**:
- Three-section layout: Song info (left) | Controls (center) | Volume/extras (right)
- Song info: Album art thumbnail (56x56), title, artist stacked
- Playback controls: Previous, Play/Pause (large circular button), Next, Shuffle icons
- Progress bar spanning full width with time markers
- Volume slider on far right

**Main Content Areas**:

1. **Library View**:
   - Grid of uploaded songs (grid-cols-1 md:grid-cols-2 lg:grid-cols-3)
   - Each card: Album art placeholder (square, aspect-square), song title, artist, duration, action menu
   - Upload button prominently placed (top-right)

2. **Playlist View**:
   - Playlist header with title, song count, total duration
   - Drag-handle icons for reordering songs
   - List view with: Rank number, album thumbnail, title/artist, duration, remove button
   - Shuffle All and Play All buttons at top

3. **Queue Panel**:
   - Side panel or expandable section showing "Now Playing" and "Up Next"
   - Compact list items with drag functionality
   - Clear visual distinction between current and queued tracks

4. **Wrapped Dashboard**:
   - Hero section with "Your 2024 Wrapped" headline and total listening stats
   - Top 5 songs displayed as large cards (grid-cols-1 md:grid-cols-2 lg:grid-cols-3 for top 3, then 2 below)
   - Each card shows: Large album art, rank badge, song title, artist, play count, total time listened
   - Additional stats cards: Total listening time, total songs played, favorite artist

**Form Components**:
- File upload: Drag-and-drop zone with dashed border and upload icon
- Text inputs for playlist names: Rounded corners (rounded-lg), proper padding (px-4 py-2)
- Buttons: Primary (solid), Secondary (outline), Icon-only (for controls)

**Icons**: Use Heroicons throughout
- Playback: play-circle, pause-circle, forward, backward, arrow-path (shuffle)
- Actions: plus-circle, trash, bars-3 (drag handle), ellipsis-vertical (menu)
- Navigation: home, queue-list, chart-bar, musical-note

### Visual Enhancements

**Waveform Visualization**:
- Subtle animated bars (h-1 to h-8) synced to playback
- Displayed beneath progress bar or as background element

**Album Art Treatment**:
- Rounded corners (rounded-md to rounded-lg)
- Subtle shadow (shadow-md)
- Gradient overlay on hover for cards
- Placeholder: Musical note icon on gradient background

**Interactive States**:
- Hover: Slight scale (scale-105) and shadow increase
- Active track: Accent border or background tint
- Dragging: Reduced opacity (opacity-50) with dashed outline

### Animations
**Use sparingly**:
- Play button pulse animation when active
- Smooth transitions for sidebar navigation (transition-all duration-200)
- Progress bar smooth updates
- Fade-in for content loading (fade-in animation)

### Images
**Placeholder Album Art**: 
- Generate colorful gradient backgrounds (use CSS gradients)
- Centered musical note icon
- Sizes: 40x40 (list), 56x56 (player), 200x200 (playlist header), 300x300 (Wrapped cards)

**No hero image needed** - this is an application interface, not a marketing page. Focus on functional UI with visual polish through album art, gradients, and sophisticated spacing.

### Accessibility
- Proper ARIA labels for all playback controls
- Keyboard navigation support (spacebar for play/pause, arrow keys for seek)
- Focus states visible on all interactive elements
- Sufficient contrast ratios for all text
- Screen reader announcements for track changes