# Element Tool Extension

A comprehensive Chrome extension for element processing, selector generation, and DOM analysis.

## Features

### 🎯 Element Selector Generation
- Generate optimal CSS selectors and XPath expressions
- Support for ID, class, attribute, and nth-child selectors
- Intelligent selector optimization and validation
- Multiple selector strategies for different use cases

### 🔍 DOM Analysis
- Complete page structure analysis
- Element statistics and hierarchy visualization
- Accessibility issue detection
- Performance metrics tracking

### ⚡ Element Processing
- Interactive element picker with visual highlighting
- Bulk data extraction from multiple selectors
- Element modification and manipulation utilities
- Real-time element information tooltips

### 📊 Data Export
- Export analysis results in JSON, CSV formats
- Configurable export options and metadata
- Bulk selector processing and results export

### ⚙️ Customization
- Comprehensive settings page with user preferences
- Configurable highlighting colors and behavior
- Keyboard shortcuts for quick access
- Debug mode and experimental features

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension directory
5. The Element Tool icon should appear in your toolbar

## Usage

### Basic Element Selection
1. Click the Element Tool icon in your toolbar
2. Click "Pick Element" or use `Alt+E` shortcut
3. Hover over any element on the page to see information
4. Click to select and generate selectors

### Advanced Analysis
1. Switch to the "Analyzer" tab in the popup
2. Click "Analyze Page" to get comprehensive DOM statistics
3. View element counts, accessibility issues, and page metrics
4. Export analysis data for further processing

### Bulk Operations
1. Go to the "Processor" tab
2. Enter multiple selectors (one per line) in the text area
3. Use "Extract Data" to get element information
4. Use "Highlight All" to visually mark all matching elements

### Settings and Configuration
1. Right-click the extension icon and select "Options"
2. Configure selector generation preferences
3. Customize highlighting colors and behavior
4. Set up export formats and analysis limits

## Keyboard Shortcuts

- `Alt+E`: Toggle element picker
- `Escape`: Cancel current operation

## Technical Details

### Architecture
- **Manifest V3** compliance with service workers
- **Content Scripts** for DOM interaction and analysis
- **Background Service Worker** for coordination
- **Popup Interface** for user interaction
- **Options Page** for configuration

### Core Components
- `ElementSelector`: Advanced selector generation
- `DOMAnalyzer`: Comprehensive page analysis
- `ElementProcessor`: Element manipulation and highlighting
- `ElementUtils`: Utility functions for element operations

### Permissions
- `activeTab`: Access current tab content
- `scripting`: Inject content scripts
- `storage`: Save user preferences
- `tabs`: Tab information access

## Development

### Project Structure
```
element-tool-extension/
├── manifest.json              # Extension manifest
├── background/
│   └── background.js          # Service worker
├── content/
│   ├── content.js            # Main content script
│   ├── element-selector.js   # Selector generation
│   ├── dom-analyzer.js       # DOM analysis
│   └── element-processor.js  # Element processing
├── popup/
│   ├── popup.html           # Popup interface
│   ├── popup.css            # Popup styles
│   └── popup.js             # Popup logic
├── options/
│   ├── options.html         # Settings page
│   ├── options.css          # Settings styles
│   └── options.js           # Settings logic
└── utils/
    ├── selector-generator.js # Selector utilities
    └── element-utils.js     # Element utilities
```

### Building
No build process required - this is a vanilla JavaScript extension.

### Testing
1. Load the extension in Chrome
2. Test on various websites with different DOM structures
3. Verify selector generation accuracy
4. Check accessibility analysis results
5. Test export functionality

## Troubleshooting

### Common Issues
- **Selectors not working**: Check if page uses Shadow DOM or iframes
- **Analysis slow**: Reduce element count limit in settings
- **Picker not activating**: Check for page script errors in console

### Debug Mode
Enable debug mode in settings to see detailed console logs for troubleshooting.

## Version History

### v1.0.0
- Initial release
- Core selector generation functionality
- DOM analysis capabilities
- Element processing tools
- Comprehensive settings page

## License

This project is provided as-is for educational and development purposes.

## Contributing

Contributions welcome! Please ensure code follows existing patterns and includes appropriate documentation.