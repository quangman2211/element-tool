class ElementToolOptions {
  constructor() {
    this.defaultSettings = {
      preferredSelectorType: 'auto',
      includeNthChild: false,
      useShortestPath: true,
      avoidClasses: 'ng-,css-,v-',
      highlightColor: '#ff6b6b',
      highlightOpacity: 20,
      showTooltips: true,
      autoRemoveDelay: 5,
      analysisDepthLimit: 10,
      elementCountLimit: 1000,
      includeHiddenElements: false,
      performanceMonitoring: true,
      pickerShortcut: 'Alt+E',
      escapeToCancel: true,
      defaultExportFormat: 'json',
      includeTimestamps: true,
      includePageMetadata: true,
      debugMode: false,
      experimentalFeatures: false,
      autoUpdateChecks: true
    };
    
    this.currentSettings = { ...this.defaultSettings };
    this.init();
  }

  init() {
    this.loadSettings().then(() => {
      this.populateForm();
      this.setupEventListeners();
      this.showStatus('Settings loaded', 'info');
    });
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.sync.get(this.defaultSettings);
      this.currentSettings = { ...this.defaultSettings, ...result };
    } catch (error) {
      console.error('Error loading settings:', error);
      this.showStatus('Error loading settings', 'error');
    }
  }

  async saveSettings() {
    try {
      await chrome.storage.sync.set(this.currentSettings);
      this.showStatus('Settings saved successfully', 'success');
      
      chrome.runtime.sendMessage({
        action: 'settingsUpdated',
        settings: this.currentSettings
      });
    } catch (error) {
      console.error('Error saving settings:', error);
      this.showStatus('Error saving settings', 'error');
    }
  }

  populateForm() {
    Object.entries(this.currentSettings).forEach(([key, value]) => {
      const element = document.getElementById(key);
      if (!element) return;

      switch (element.type) {
        case 'checkbox':
          element.checked = value;
          break;
        case 'range':
          element.value = value;
          this.updateRangeDisplay(element);
          break;
        case 'number':
          element.value = value;
          break;
        case 'color':
          element.value = value;
          break;
        default:
          element.value = value;
      }
    });
  }

  collectFormData() {
    const settings = {};
    
    Object.keys(this.defaultSettings).forEach(key => {
      const element = document.getElementById(key);
      if (!element) return;

      switch (element.type) {
        case 'checkbox':
          settings[key] = element.checked;
          break;
        case 'range':
        case 'number':
          settings[key] = parseInt(element.value);
          break;
        default:
          settings[key] = element.value;
      }
    });

    return settings;
  }

  setupEventListeners() {
    document.getElementById('saveSettings').addEventListener('click', () => {
      this.handleSaveSettings();
    });

    document.getElementById('resetSettings').addEventListener('click', () => {
      this.handleResetSettings();
    });

    document.getElementById('exportSettings').addEventListener('click', () => {
      this.handleExportSettings();
    });

    document.getElementById('importSettings').addEventListener('click', () => {
      this.handleImportSettings();
    });

    document.getElementById('importFile').addEventListener('change', (e) => {
      this.handleFileImport(e);
    });

    document.getElementById('helpLink').addEventListener('click', (e) => {
      e.preventDefault();
      this.showHelp();
    });

    document.getElementById('reportIssue').addEventListener('click', (e) => {
      e.preventDefault();
      this.reportIssue();
    });

    const rangeInputs = document.querySelectorAll('input[type="range"]');
    rangeInputs.forEach(input => {
      input.addEventListener('input', (e) => {
        this.updateRangeDisplay(e.target);
      });
    });

    document.addEventListener('input', () => {
      this.validateForm();
    });

    document.addEventListener('change', () => {
      this.validateForm();
    });
  }

  async handleSaveSettings() {
    const saveButton = document.getElementById('saveSettings');
    saveButton.classList.add('loading');
    
    try {
      const newSettings = this.collectFormData();
      
      if (this.validateSettings(newSettings)) {
        this.currentSettings = newSettings;
        await this.saveSettings();
      }
    } catch (error) {
      this.showStatus('Error saving settings', 'error');
    } finally {
      saveButton.classList.remove('loading');
    }
  }

  handleResetSettings() {
    if (confirm('Are you sure you want to reset all settings to default values?')) {
      this.currentSettings = { ...this.defaultSettings };
      this.populateForm();
      this.showStatus('Settings reset to defaults', 'info');
    }
  }

  handleExportSettings() {
    try {
      const settingsData = {
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        settings: this.currentSettings
      };

      const blob = new Blob([JSON.stringify(settingsData, null, 2)], {
        type: 'application/json'
      });
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `element-tool-settings-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      
      URL.revokeObjectURL(url);
      this.showStatus('Settings exported successfully', 'success');
    } catch (error) {
      this.showStatus('Error exporting settings', 'error');
    }
  }

  handleImportSettings() {
    document.getElementById('importFile').click();
  }

  async handleFileImport(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      if (this.validateImportData(data)) {
        this.currentSettings = { ...this.defaultSettings, ...data.settings };
        this.populateForm();
        this.showStatus('Settings imported successfully', 'success');
      } else {
        this.showStatus('Invalid settings file format', 'error');
      }
    } catch (error) {
      this.showStatus('Error importing settings file', 'error');
    }
    
    event.target.value = '';
  }

  validateImportData(data) {
    return data && 
           data.version && 
           data.settings && 
           typeof data.settings === 'object';
  }

  validateSettings(settings) {
    const errors = [];

    if (settings.highlightOpacity < 0 || settings.highlightOpacity > 100) {
      errors.push('Highlight opacity must be between 0 and 100');
    }

    if (settings.analysisDepthLimit < 1 || settings.analysisDepthLimit > 20) {
      errors.push('Analysis depth limit must be between 1 and 20');
    }

    if (settings.elementCountLimit < 100 || settings.elementCountLimit > 10000) {
      errors.push('Element count limit must be between 100 and 10000');
    }

    if (settings.autoRemoveDelay < 0 || settings.autoRemoveDelay > 60) {
      errors.push('Auto-remove delay must be between 0 and 60 seconds');
    }

    if (errors.length > 0) {
      this.showStatus(errors.join('; '), 'error');
      return false;
    }

    return true;
  }

  validateForm() {
    const settings = this.collectFormData();
    return this.validateSettings(settings);
  }

  updateRangeDisplay(rangeInput) {
    const valueDisplay = document.getElementById(rangeInput.id + 'Value');
    if (valueDisplay) {
      const value = rangeInput.value;
      const suffix = rangeInput.id === 'highlightOpacity' ? '%' : '';
      valueDisplay.textContent = value + suffix;
    }
  }

  showStatus(message, type = 'info') {
    const statusElement = document.getElementById('status');
    statusElement.textContent = message;
    statusElement.className = `status ${type}`;
    
    setTimeout(() => {
      statusElement.textContent = '';
      statusElement.className = 'status';
    }, type === 'error' ? 5000 : 3000);
  }

  showHelp() {
    const helpContent = `
Element Tool Extension Help

Selector Generation:
• Preferred Selector Type: Choose the default method for generating selectors
• Include nth-child: Add position-based selectors for more specificity
• Use shortest path: Generate minimal selector paths when possible
• Avoid dynamic classes: Skip CSS classes that change frequently

Element Highlighting:
• Highlight Color: Color used to outline selected elements
• Highlight Opacity: Background color transparency (0-100%)
• Show tooltips: Display element information on hover
• Auto-remove highlights: Automatically clear highlights after set time

Analysis Settings:
• Analysis depth limit: Maximum DOM tree depth to examine
• Element count limit: Maximum elements to analyze in detail
• Include hidden elements: Analyze display:none and visibility:hidden elements
• Performance monitoring: Track and display analysis timing

Export Settings:
• Default export format: JSON, CSV, or XML for data exports
• Include timestamps: Add creation time to exported data
• Include page metadata: Add URL, title, and page info to exports

Keyboard Shortcuts:
• Alt+E: Toggle element picker mode
• Escape: Cancel current operation

Advanced Settings:
• Debug mode: Enable detailed console logging
• Experimental features: Access beta functionality
• Auto-update checks: Check for extension updates

For more help, visit the extension documentation or report issues through the feedback link.
    `;

    alert(helpContent);
  }

  reportIssue() {
    const issueUrl = 'https://github.com/your-repo/element-tool-extension/issues/new';
    const systemInfo = this.getSystemInfo();
    
    const body = encodeURIComponent(`
**Issue Description:**
[Describe the issue you're experiencing]

**Steps to Reproduce:**
1. 
2. 
3. 

**Expected Behavior:**
[What you expected to happen]

**Actual Behavior:**
[What actually happened]

**System Information:**
${systemInfo}

**Settings:**
\`\`\`json
${JSON.stringify(this.currentSettings, null, 2)}
\`\`\`
    `);

    window.open(`${issueUrl}?body=${body}`, '_blank');
  }

  getSystemInfo() {
    const userAgent = navigator.userAgent;
    const platform = navigator.platform;
    const language = navigator.language;
    
    return `
- Browser: ${userAgent}
- Platform: ${platform}
- Language: ${language}
- Extension Version: 1.0.0
- Settings Version: 1.0.0
    `.trim();
  }

  async getStorageUsage() {
    try {
      const usage = await chrome.storage.sync.getBytesInUse();
      const quota = chrome.storage.sync.QUOTA_BYTES;
      return {
        used: usage,
        total: quota,
        percentage: Math.round((usage / quota) * 100)
      };
    } catch (error) {
      return null;
    }
  }

  async clearAllData() {
    if (confirm('This will clear all extension data including settings and saved selectors. Are you sure?')) {
      try {
        await chrome.storage.sync.clear();
        await chrome.storage.local.clear();
        
        this.currentSettings = { ...this.defaultSettings };
        this.populateForm();
        this.showStatus('All data cleared', 'info');
      } catch (error) {
        this.showStatus('Error clearing data', 'error');
      }
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new ElementToolOptions();
});