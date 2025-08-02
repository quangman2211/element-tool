class ElementToolPopup {
  constructor() {
    this.currentTab = 'selector';
    this.currentAnalysis = null;
    this.selectedElementData = null;
    this.hasSidePanelSupport = false;
    this.init();
  }

  async init() {
    await this.checkSidePanelSupport();
    this.setupEventListeners();
    this.setupTabs();
    await this.checkInitialStatus();
    await this.loadCurrentTab();
    this.notifyPopupOpened();
    this.setupSidePanelMigration();
  }

  async checkSidePanelSupport() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'checkSidePanelSupport' });
      this.hasSidePanelSupport = response.supported;
    } catch (error) {
      this.hasSidePanelSupport = false;
    }
  }

  async checkInitialStatus() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        const response = await chrome.runtime.sendMessage({
          action: 'getTabStatus',
          tabId: tab.id
        });
        
        if (response && response.status) {
          this.updatePageStatus(response.status);
        } else {
          this.updateStatus('Checking page compatibility...');
        }
      }
    } catch (error) {
      console.error('Error checking initial status:', error);
      this.updateStatus('Error checking page status');
    }
  }

  updatePageStatus(status) {
    const statusElement = document.getElementById('status');
    const activateBtn = document.getElementById('activatePicker');
    
    // Clear any existing status classes
    statusElement.className = 'status';
    
    switch (status.state) {
      case 'ready':
        statusElement.textContent = status.message || 'Ready';
        statusElement.classList.add('status-ready');
        activateBtn.disabled = false;
        activateBtn.title = 'Click to activate element picker';
        break;
        
      case 'not_available':
        statusElement.textContent = status.message || 'Not available on this page';
        statusElement.classList.add('status-unavailable');
        activateBtn.disabled = true;
        activateBtn.title = this.getUnavailableTooltip(status.reason);
        break;
        
      case 'permission_required':
        statusElement.textContent = status.message || 'Permission required';
        statusElement.classList.add('status-permission');
        activateBtn.disabled = true;
        activateBtn.title = this.getUnavailableTooltip(status.reason);
        break;
        
      case 'loading':
        statusElement.textContent = status.message || 'Loading...';
        statusElement.classList.add('status-loading');
        activateBtn.disabled = true;
        activateBtn.title = 'Page is still loading';
        break;
        
      case 'error':
        statusElement.textContent = status.message || 'Error';
        statusElement.classList.add('status-error');
        activateBtn.disabled = true;
        activateBtn.title = 'Error checking page compatibility';
        break;
        
      default:
        statusElement.textContent = 'Unknown status';
        statusElement.classList.add('status-error');
        activateBtn.disabled = true;
        activateBtn.title = 'Unknown page status';
    }
  }

  getUnavailableTooltip(reason) {
    switch (reason) {
      case 'incompatible_url':
        return 'Extension cannot run on chrome://, about:, or other restricted pages';
      case 'file_access':
        return 'Enable "Allow access to file URLs" in extension settings';
      case 'injection_failed':
        return 'Page security policy prevents extension access';
      default:
        return 'Element picker is not available on this page';
    }
  }

  setupSidePanelMigration() {
    if (this.hasSidePanelSupport) {
      this.showSidePanelOption();
    }
  }

  showSidePanelOption() {
    const header = document.querySelector('.header');
    const migrationBanner = document.createElement('div');
    migrationBanner.className = 'migration-banner';
    migrationBanner.innerHTML = `
      <div class="migration-content">
        <span class="migration-text">✨ Use Side Panel for better element picking</span>
        <button id="openSidePanelBtn" class="migration-btn">Switch</button>
      </div>
    `;
    header.appendChild(migrationBanner);

    document.getElementById('openSidePanelBtn').addEventListener('click', () => {
      this.openSidePanel();
    });
  }

  async openSidePanel() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.sidePanel.open({ windowId: tab.windowId });
      window.close();
    } catch (error) {
      console.error('Error opening side panel:', error);
      this.updateStatus('Error opening side panel');
    }
  }

  setupEventListeners() {
    document.getElementById('activatePicker').addEventListener('click', () => this.activateElementPicker());
    document.getElementById('deactivatePicker').addEventListener('click', () => this.deactivateElementPicker());
    document.getElementById('testSelectorBtn').addEventListener('click', () => this.testSelector());
    document.getElementById('analyzePageBtn').addEventListener('click', () => this.analyzePage());
    document.getElementById('exportAnalysisBtn').addEventListener('click', () => this.exportAnalysis());
    document.getElementById('highlightBtn').addEventListener('click', () => this.highlightElement());
    document.getElementById('bulkExtractBtn').addEventListener('click', () => this.bulkExtractData());
    document.getElementById('bulkHighlightBtn').addEventListener('click', () => this.bulkHighlightElements());
    document.getElementById('exportJsonBtn').addEventListener('click', () => this.exportData('json'));
    document.getElementById('exportCsvBtn').addEventListener('click', () => this.exportData('csv'));
    document.getElementById('clearAllBtn').addEventListener('click', () => this.clearAll());
    document.getElementById('optionsBtn').addEventListener('click', () => this.openOptions());
    document.getElementById('helpBtn').addEventListener('click', () => this.showHelp());

    // Event delegation for selector items copy functionality
    document.getElementById('selectorResults').addEventListener('click', (event) => {
      const selectorItem = event.target.closest('.selector-item');
      if (selectorItem) {
        const selectorValue = selectorItem.dataset.selectorValue;
        if (selectorValue) {
          navigator.clipboard.writeText(selectorValue);
        }
      }
    });

    document.getElementById('testSelector').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.testSelector();
    });

    chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
      if (message.action === 'elementSelected' || message.action === 'elementSelectedData') {
        this.handleElementSelected(message.data);
      } else if (message.action === 'statusUpdate') {
        // Only update status if it's for the currently active tab
        try {
          const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (currentTab && message.tabId === currentTab.id) {
            this.updatePageStatus(message.status);
          }
        } catch (error) {
          console.error('Error checking current tab for status update:', error);
        }
      }
    });
    
    window.addEventListener('beforeunload', () => {
      this.notifyPopupClosed();
    });
  }

  setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
      button.addEventListener('click', async () => {
        const tabName = button.dataset.tab;
        
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));
        
        button.classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');
        
        this.currentTab = tabName;
        await this.loadCurrentTab();
      });
    });
  }

  async loadCurrentTab() {
    switch (this.currentTab) {
      case 'selector':
        await this.loadSelectorTab();
        break;
      case 'analyzer':
        this.loadAnalyzerTab();
        break;
      case 'processor':
        this.loadProcessorTab();
        break;
    }
  }

  async loadSelectorTab() {
    if (this.selectedElementData) {
      this.displaySelectedElement(this.selectedElementData);
      await this.displaySelectorResults(this.selectedElementData);
    }
  }

  loadAnalyzerTab() {
    if (this.currentAnalysis) {
      this.displayAnalysisResults(this.currentAnalysis);
    }
  }

  loadProcessorTab() {
  }

  async notifyPopupOpened() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const response = await chrome.runtime.sendMessage({
        action: 'popupOpened',
        tabId: tab.id
      });
      
      if (response && response.pendingData) {
        this.handleElementSelected(response.pendingData);
      }
    } catch (error) {
      console.error('Error notifying popup opened:', error);
    }
  }

  async notifyPopupClosed() {
    try {
      await chrome.runtime.sendMessage({ action: 'popupClosed' });
    } catch (error) {
      console.error('Error notifying popup closed:', error);
    }
  }

  async activateElementPicker() {
    const activateBtn = document.getElementById('activatePicker');
    
    // Check if button is disabled
    if (activateBtn.disabled) {
      return;
    }
    
    try {
      this.updateStatus('Element picker active');
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Double-check page status before proceeding
      const response = await chrome.runtime.sendMessage({
        action: 'getTabStatus',
        tabId: tab.id
      });
      
      if (response && response.status && response.status.state !== 'ready') {
        this.updatePageStatus(response.status);
        return;
      }
      
      await chrome.tabs.sendMessage(tab.id, { action: 'activateElementPicker' });
      
      activateBtn.classList.add('loading');
    } catch (error) {
      this.updateStatus('Error activating picker');
      console.error('Error activating element picker:', error);
    }
  }

  async deactivateElementPicker() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      await chrome.tabs.sendMessage(tab.id, { action: 'deactivateElementPicker' });
      
      document.getElementById('activatePicker').classList.remove('loading');
      
      // Check current page status instead of hardcoding 'Ready'
      await this.checkInitialStatus();
    } catch (error) {
      this.updateStatus('Error deactivating picker');
      console.error('Error deactivating element picker:', error);
    }
  }

  async handleElementSelected(data) {
    this.selectedElementData = data;
    this.updateStatus('Element selected');
    
    if (this.currentTab === 'selector') {
      this.displaySelectedElement(data);
      await this.displaySelectorResults(data);
    }
    
    document.getElementById('activatePicker').classList.remove('loading');
  }

  displaySelectedElement(data) {
    const container = document.getElementById('selectedElement');
    
    container.innerHTML = `
      <div class="element-tag">&lt;${data.tagName}&gt;</div>
      <div class="element-details">
        ${data.id ? `<div><strong>ID:</strong> ${data.id}</div>` : ''}
        ${data.className ? `<div><strong>Class:</strong> ${data.className}</div>` : ''}
        ${data.info && data.info.text && data.info.text.direct ? 
          `<div><strong>Text:</strong> ${data.info.text.direct.substring(0, 50)}${data.info.text.direct.length > 50 ? '...' : ''}</div>` : ''}
      </div>
    `;
  }

  async displaySelectorResults(data) {
    const container = document.getElementById('selectorResults');
    
    if (!data.selector) {
      container.innerHTML = '<p class="no-results">No selectors available</p>';
      return;
    }

    const selectors = [];
    
    if (data.selector) {
      const status = await this.testSelectorUniqueness(data.selector);
      selectors.push({ type: 'Optimal', value: data.selector, status });
    }
    
    if (data.id) {
      const idSelector = `#${data.id}`;
      const status = await this.testSelectorUniqueness(idSelector);
      selectors.push({ type: 'ID', value: idSelector, status });
    }
    
    if (data.className) {
      // Filter out extension classes to avoid including them in selectors
      const extensionClasses = ['element-tool-highlight', 'element-tool-highlight-hover', 'element-tool-highlight-selected'];
      const classes = data.className.split(' ')
        .filter(cls => cls.trim() && !extensionClasses.includes(cls));
      
      if (classes.length > 0) {
        const classSelector = `${data.tagName.toLowerCase()}.${classes.join('.')}`;
        const status = await this.testSelectorUniqueness(classSelector);
        selectors.push({ 
          type: 'Class', 
          value: classSelector, 
          status 
        });
      }
    }

    container.innerHTML = selectors.map(selector => `
      <div class="selector-item" data-selector-value="${selector.value}">
        <div class="selector-type">${selector.type}</div>
        <div class="selector-value">${selector.value}</div>
        <div class="selector-status selector-${selector.status}">
          ${selector.status === 'unique' ? '✓ Unique' : '⚠ Multiple matches'}
        </div>
      </div>
    `).join('');
  }

  async testSelectorUniqueness(selector) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const results = await chrome.tabs.sendMessage(tab.id, {
        action: 'testSelector',
        selector: selector
      });

      if (results && results.elements !== undefined) {
        return results.elements === 1 ? 'unique' : 'multiple';
      }
      return 'multiple';
    } catch (error) {
      console.error('Error testing selector uniqueness:', error);
      return 'multiple';
    }
  }

  async testSelector() {
    const selector = document.getElementById('testSelector').value.trim();
    const resultsContainer = document.getElementById('testResults');
    
    if (!selector) {
      resultsContainer.innerHTML = '<div class="test-error">Please enter a selector</div>';
      return;
    }

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const results = await chrome.tabs.sendMessage(tab.id, {
        action: 'testSelector',
        selector: selector
      });

      if (results && results.elements !== undefined) {
        const count = results.elements;
        const details = results.details || [];
        
        if (count === 0) {
          resultsContainer.innerHTML = '<div class="test-warning">No elements found</div>';
        } else if (count === 1) {
          const element = details[0];
          let detailsHtml = '<div class="test-success">✓ Found 1 element (unique)</div>';
          if (element) {
            detailsHtml += `
              <div class="element-details">
                <div><strong>Tag:</strong> &lt;${element.tagName.toLowerCase()}&gt;</div>
                ${element.id ? `<div><strong>ID:</strong> ${element.id}</div>` : ''}
                ${element.className ? `<div><strong>Class:</strong> ${element.className}</div>` : ''}
                ${element.text ? `<div><strong>Text:</strong> ${element.text}</div>` : ''}
              </div>
            `;
          }
          resultsContainer.innerHTML = detailsHtml;
        } else {
          let detailsHtml = `<div class="test-warning">⚠ Found ${count} elements</div>`;
          if (details.length > 0) {
            detailsHtml += '<div class="elements-list">';
            details.forEach((element, index) => {
              detailsHtml += `
                <div class="element-item">
                  <div class="element-index">${index + 1}.</div>
                  <div class="element-info">
                    <div><strong>&lt;${element.tagName.toLowerCase()}&gt;</strong></div>
                    ${element.id ? `<div>ID: ${element.id}</div>` : ''}
                    ${element.className ? `<div>Class: ${element.className}</div>` : ''}
                    ${element.text ? `<div>Text: ${element.text}</div>` : ''}
                  </div>
                </div>
              `;
            });
            if (count > details.length) {
              detailsHtml += `<div class="more-elements">... and ${count - details.length} more elements</div>`;
            }
            detailsHtml += '</div>';
          }
          resultsContainer.innerHTML = detailsHtml;
        }
      } else {
        resultsContainer.innerHTML = '<div class="test-error">Invalid selector</div>';
      }
    } catch (error) {
      resultsContainer.innerHTML = '<div class="test-error">Error testing selector</div>';
      console.error('Error testing selector:', error);
    }
  }

  async analyzePage() {
    this.updateStatus('Analyzing page...');
    document.getElementById('analyzePageBtn').classList.add('loading');
    
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const analysis = await chrome.tabs.sendMessage(tab.id, { action: 'analyzePageElements' });
      
      this.currentAnalysis = analysis.analysis;
      this.displayAnalysisResults(this.currentAnalysis);
      this.updateStatus('Analysis complete');
    } catch (error) {
      this.updateStatus('Error analyzing page');
      console.error('Error analyzing page:', error);
    } finally {
      document.getElementById('analyzePageBtn').classList.remove('loading');
    }
  }

  displayAnalysisResults(analysis) {
    if (!analysis) return;

    document.getElementById('totalElements').textContent = analysis.domStats.totalElements;
    document.getElementById('totalForms').textContent = analysis.forms.length;
    document.getElementById('totalLinks').textContent = analysis.links.length;
    document.getElementById('totalImages').textContent = analysis.images.length;

    const domStatsContainer = document.getElementById('domStats');
    const topTags = Object.entries(analysis.domStats.byTagName)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10);

    domStatsContainer.innerHTML = topTags.map(([tag, count]) => `
      <div class="dom-stat-item">
        <span class="dom-stat-tag">&lt;${tag}&gt;</span>
        <span class="dom-stat-count">${count}</span>
      </div>
    `).join('');

    const accessibilityContainer = document.getElementById('accessibilityIssues');
    const issues = analysis.accessibility.issues;
    
    if (issues.length === 0) {
      accessibilityContainer.innerHTML = '<div class="test-success">✓ No accessibility issues found</div>';
    } else {
      accessibilityContainer.innerHTML = issues.slice(0, 5).map(issue => `
        <div class="issue-item">
          <div class="issue-type">${issue.type.replace('-', ' ').toUpperCase()}</div>
          <div class="issue-description">${issue.element} element (${issue.severity})</div>
        </div>
      `).join('');
      
      if (issues.length > 5) {
        accessibilityContainer.innerHTML += `<div class="issue-item">... and ${issues.length - 5} more issues</div>`;
      }
    }
  }

  async exportAnalysis() {
    if (!this.currentAnalysis) {
      this.updateStatus('No analysis data to export');
      return;
    }

    try {
      const dataStr = JSON.stringify(this.currentAnalysis, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `page-analysis-${new Date().toISOString().slice(0, 19)}.json`;
      a.click();
      
      URL.revokeObjectURL(url);
      this.updateStatus('Analysis exported');
    } catch (error) {
      this.updateStatus('Error exporting analysis');
      console.error('Error exporting analysis:', error);
    }
  }

  async highlightElement() {
    const selector = document.getElementById('manipulateSelector').value.trim();
    
    if (!selector) {
      this.updateStatus('Please enter a selector');
      return;
    }

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.tabs.sendMessage(tab.id, {
        action: 'highlightElement',
        selector: selector
      });
      
      this.updateStatus('Element highlighted');
    } catch (error) {
      this.updateStatus('Error highlighting element');
      console.error('Error highlighting element:', error);
    }
  }

  async bulkExtractData() {
    const selectors = document.getElementById('bulkSelectors').value
      .split('\n')
      .map(s => s.trim())
      .filter(s => s);

    if (selectors.length === 0) {
      this.updateStatus('Please enter selectors');
      return;
    }

    this.updateStatus('Extracting data...');
    document.getElementById('bulkExtractBtn').classList.add('loading');

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const results = await chrome.tabs.sendMessage(tab.id, {
        action: 'bulkExtractData',
        selectors: selectors
      });

      this.displayProcessorResults(results, 'extraction');
      this.updateStatus('Data extracted');
    } catch (error) {
      this.updateStatus('Error extracting data');
      console.error('Error extracting data:', error);
    } finally {
      document.getElementById('bulkExtractBtn').classList.remove('loading');
    }
  }

  async bulkHighlightElements() {
    const selectors = document.getElementById('bulkSelectors').value
      .split('\n')
      .map(s => s.trim())
      .filter(s => s);

    if (selectors.length === 0) {
      this.updateStatus('Please enter selectors');
      return;
    }

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      for (const selector of selectors) {
        await chrome.tabs.sendMessage(tab.id, {
          action: 'highlightElement',
          selector: selector
        });
      }
      
      this.updateStatus(`Highlighted ${selectors.length} element groups`);
    } catch (error) {
      this.updateStatus('Error highlighting elements');
      console.error('Error highlighting elements:', error);
    }
  }

  displayProcessorResults(results, type) {
    const container = document.getElementById('processorResults');
    
    if (!results || results.length === 0) {
      container.innerHTML = '<p class="no-results">No results</p>';
      return;
    }

    if (type === 'extraction') {
      container.innerHTML = `
        <div class="test-success">Extracted data from ${results.length} element groups</div>
        <pre>${JSON.stringify(results.slice(0, 3), null, 2)}</pre>
        ${results.length > 3 ? `<div>... and ${results.length - 3} more results</div>` : ''}
      `;
    } else {
      container.innerHTML = `<pre>${JSON.stringify(results, null, 2)}</pre>`;
    }
  }

  async exportData(format) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const data = await chrome.tabs.sendMessage(tab.id, { action: 'exportData' });
      
      let content, filename, mimeType;
      
      if (format === 'json') {
        content = JSON.stringify(data.data, null, 2);
        filename = `element-data-${new Date().toISOString().slice(0, 19)}.json`;
        mimeType = 'application/json';
      } else if (format === 'csv') {
        content = this.convertToCSV(data.data.selectedElements);
        filename = `element-data-${new Date().toISOString().slice(0, 19)}.csv`;
        mimeType = 'text/csv';
      }
      
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      
      URL.revokeObjectURL(url);
      this.updateStatus(`Data exported as ${format.toUpperCase()}`);
    } catch (error) {
      this.updateStatus('Error exporting data');
      console.error('Error exporting data:', error);
    }
  }

  convertToCSV(data) {
    if (!data || data.length === 0) return '';
    
    const headers = ['selector', 'timestamp', 'tagName', 'id', 'className', 'text'];
    const rows = data.map(item => [
      item.selector || '',
      item.timestamp || '',
      item.info?.tagName || '',
      item.info?.id || '',
      item.info?.className || '',
      item.info?.text?.direct || ''
    ]);
    
    return [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
  }

  async clearAll() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.tabs.sendMessage(tab.id, { action: 'removeHighlight' });
      
      this.selectedElementData = null;
      this.currentAnalysis = null;
      
      document.getElementById('selectedElement').innerHTML = '<p class="no-selection">No element selected</p>';
      document.getElementById('selectorResults').innerHTML = '<p class="no-results">Select an element to see selectors</p>';
      document.getElementById('testResults').innerHTML = '';
      document.getElementById('processorResults').innerHTML = '<p class="no-results">No operations performed</p>';
      document.getElementById('testSelector').value = '';
      document.getElementById('manipulateSelector').value = '';
      document.getElementById('bulkSelectors').value = '';
      
      this.updateStatus('Cleared all data');
    } catch (error) {
      console.error('Error clearing data:', error);
    }
  }

  openOptions() {
    chrome.runtime.openOptionsPage();
  }

  showHelp() {
    const helpText = `
Element Tool Help:

Keyboard Shortcuts:
• Alt + E: Toggle element picker

Selector Tab:
• Pick elements by clicking "Pick Element" or using Alt + E
• Generated selectors are automatically copied when clicked
• Test selectors in the input field

Analyzer Tab:
• Analyze complete page structure and statistics
• Export analysis data as JSON
• View accessibility issues

Processor Tab:
• Highlight elements using selectors
• Bulk extract data from multiple selectors
• Export extracted data as JSON or CSV

Tips:
• Use CSS selectors or XPath expressions
• Click on generated selectors to copy them
• Use bulk operations for processing multiple elements
    `.trim();

    alert(helpText);
  }

  updateStatus(message) {
    document.getElementById('status').textContent = message;
    setTimeout(() => {
      if (document.getElementById('status').textContent === message) {
        // Instead of hardcoding 'Ready', check the current page status
        this.checkInitialStatus();
      }
    }, 3000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new ElementToolPopup();
});