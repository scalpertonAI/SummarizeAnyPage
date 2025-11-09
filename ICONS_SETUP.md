# Icon Setup Guide

The SummarizeAnyPage extension requires three icon files. You can use placeholder icons for testing or create custom professional icons.

## Required Icons

- `src/icons/icon16.png` - 16x16 pixels (toolbar icon)
- `src/icons/icon48.png` - 48x48 pixels (extension management)
- `src/icons/icon128.png` - 128x128 pixels (Chrome Web Store)

## Quick Setup: Placeholder Icons

### Option 1: Using ImageMagick (Command Line)

If you have ImageMagick installed:

```bash
# Create icons directory
mkdir -p src/icons

# Create simple colored placeholder icons
convert -size 16x16 xc:#667eea src/icons/icon16.png
convert -size 48x48 xc:#667eea src/icons/icon48.png
convert -size 128x128 xc:#667eea src/icons/icon128.png
```

### Option 2: Using Python (PIL/Pillow)

If you have Python and Pillow installed:

```bash
# Create icons directory
mkdir -p src/icons

# Run this Python script
python3 << 'EOF'
from PIL import Image

# Create simple gradient icons
for size in [16, 48, 128]:
    img = Image.new('RGB', (size, size), color='#667eea')
    img.save(f'src/icons/icon{size}.png')
    print(f'Created icon{size}.png')
EOF
```

### Option 3: Download from Web

Visit any of these free icon generators:

1. **Favicon Generator**: https://www.favicon-generator.org/
   - Upload any square image
   - Download generated icons
   - Rename to `icon16.png`, `icon48.png`, `icon128.png`

2. **RealFaviconGenerator**: https://realfavicongenerator.net/
   - Upload image
   - Generate all sizes
   - Download and rename

### Option 4: Manual Creation (Any Graphics Editor)

Create three PNG files manually:
- Open your favorite graphics editor (GIMP, Photoshop, Canva, etc.)
- Create new images at 16x16, 48x48, and 128x128 pixels
- Fill with a solid color or simple design
- Export as PNG
- Save in `src/icons/` folder

## Professional Icons (Recommended for Production)

### Design Guidelines

1. **Concept**: Icon should represent summarization/document processing
   - Document with sparkles
   - Paper with lightning bolt
   - Book with summary lines
   - AI/brain symbol with text

2. **Colors**: Match extension theme
   - Primary: #667eea (purple-blue)
   - Secondary: #764ba2 (purple)
   - Use gradient from primary to secondary
   - White/light icons work well on dark backgrounds

3. **Style**:
   - Modern, flat design
   - Clear and recognizable at 16x16
   - Avoid too much detail
   - High contrast

4. **Format**:
   - PNG with transparency
   - RGB color mode
   - 72 DPI minimum

### Design Tools

**Free:**
- [Figma](https://figma.com) - Professional design tool
- [Canva](https://canva.com) - Easy templates
- [GIMP](https://gimp.org) - Open source image editor
- [Inkscape](https://inkscape.org) - Vector graphics

**Paid:**
- Adobe Illustrator
- Adobe Photoshop
- Affinity Designer

### Icon Resources

**Free Icon Sets** (modify to your needs):
- [Heroicons](https://heroicons.com/)
- [Feather Icons](https://feathericons.com/)
- [Material Icons](https://fonts.google.com/icons)
- [Ionicons](https://ionic.io/ionicons)

**AI Icon Generators**:
- [IconKit](https://iconkit.ai/)
- [Bing Image Creator](https://www.bing.com/images/create)
- Midjourney (with subscription)

### Example Icon Design Prompts (for AI tools)

```
"A modern flat icon of a document with sparkles, purple and blue gradient,
simple design, suitable for Chrome extension, transparent background,
128x128 pixels"

"Minimalist icon showing a piece of paper transforming into bullet points,
gradient from #667eea to #764ba2, clean modern style, Chrome extension icon"

"Simple flat icon of an open book with AI sparkles above it, purple gradient,
professional look, transparent PNG, square format"
```

## Verification

After creating/adding icons, verify they work:

1. Make sure all three files exist:
   ```bash
   ls -la src/icons/
   # Should show: icon16.png, icon48.png, icon128.png
   ```

2. Check file sizes:
   ```bash
   file src/icons/*.png
   # Should show correct dimensions
   ```

3. Load extension in Chrome:
   - Go to `chrome://extensions/`
   - Reload the extension
   - Icon should appear in the toolbar
   - Check extension management page for 48px icon
   - If publishing to Web Store, 128px icon will be used

## Troubleshooting

**Icons not showing:**
- Verify file paths match manifest.json exactly
- Check files are PNG format (not JPG or other)
- Reload extension from chrome://extensions/
- Clear Chrome cache and restart browser

**Icons look blurry:**
- Ensure exact pixel dimensions (16x16, 48x48, 128x128)
- Don't use JPG (artifacts and compression)
- Export at 100% quality from design tool
- Use PNG-8 or PNG-24 format

**Icons don't match theme:**
- Update colors to match popup gradient
- Test against both light and dark Chrome themes
- Consider adding a subtle border or shadow

## Quick Test Command

After setting up icons, run this to verify:

```bash
# Check all required files exist
test -f src/icons/icon16.png && \
test -f src/icons/icon48.png && \
test -f src/icons/icon128.png && \
echo "✅ All icon files found!" || \
echo "❌ Missing icon files - please create them"
```

---

**Note**: For quick testing, placeholder colored squares work fine. For Chrome Web Store publishing, invest time in professional custom icons to make your extension stand out.
