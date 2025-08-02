class ElementToolContentScript {
  constructor() {
    this.isInitialized = false;
    this.activeMode = null;
    this.selectedElements = [];
    this.init();
  }

  init() {
    if (this.isInitialized) return;
    
    this.isInitialized = true;
    this.setupMessageListener();
    this.setupKeyboardShortcuts();
    
    console.log('Element Tool Content Script initialized');
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      switch (request.action) {
        case 'activateElementPicker':
          this.activateElementPicker();
          sendResponse({ success: true });
          break;
          
        case 'deactivateElementPicker':
          this.deactivateElementPicker();
          sendResponse({ success: true });
          break;
          
        case 'generateSelector':
          this.generateSelectorForElement(request.element);
          sendResponse({ success: true });
          break;
          
        case 'analyzePageElements':
          const analysis = this.analyzePageElements();
          sendResponse({ analysis });
          break;
          
        case 'highlightElement':
          this.highlightElementBySelector(request.selector);
          sendResponse({ success: true });
          break;
          
        case 'removeHighlight':
          this.removeAllHighlights();
          sendResponse({ success: true });
          break;
          
        case 'getElementInfo':
          const info = this.getElementInfo(request.selector);
          sendResponse({ info });
          break;
          
        case 'testSelector':
          const testResults = this.testSelector(request.selector);
          sendResponse(testResults);
          break;
          
        case 'bulkExtractData':
          const extractResults = this.bulkExtractData(request.selectors);
          sendResponse(extractResults);
          break;
          
        case 'exportData':
          const data = this.exportCurrentData();
          sendResponse({ data });
          break;
          
        case 'ping':
          sendResponse({ success: true, ready: true });
          break;
          
        default:
          sendResponse({ error: 'Unknown action' });
      }
      return true;
    });
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.key === 'e') {
        e.preventDefault();
        this.toggleElementPicker();
      }
      
      if (e.key === 'Escape' && this.activeMode) {
        this.deactivateAllModes();
      }
    });
  }

  activateElementPicker() {
    if (this.activeMode === 'picker') return;
    
    this.deactivateAllModes();
    this.activeMode = 'picker';
    
    document.body.style.cursor = 'crosshair';
    document.addEventListener('click', this.handleElementClick, true);
    document.addEventListener('mouseover', this.handleElementHover, true);
    document.addEventListener('mouseout', this.handleElementMouseOut, true);
    
    this.showNotification('Element picker activated. Click on any element to select it.');
  }

  deactivateElementPicker() {
    if (this.activeMode !== 'picker') return;
    
    this.activeMode = null;
    document.body.style.cursor = '';
    document.removeEventListener('click', this.handleElementClick, true);
    document.removeEventListener('mouseover', this.handleElementHover, true);
    document.removeEventListener('mouseout', this.handleElementMouseOut, true);
    
    this.removeAllHighlights();
    this.hideNotification();
  }

  toggleElementPicker() {
    if (this.activeMode === 'picker') {
      this.deactivateElementPicker();
    } else {
      this.activateElementPicker();
    }
  }

  deactivateAllModes() {
    this.deactivateElementPicker();
    this.removeAllHighlights();
  }

  handleElementClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const element = e.target;
    this.selectElement(element);
  }

  handleElementHover = (e) => {
    this.highlightElement(e.target);
  }

  handleElementMouseOut = (e) => {
    this.removeElementHighlight(e.target);
  }

  selectElement(element) {
    const elementData = {
      element: element,
      selector: window.ElementSelector?.generateSelector(element),
      selectorVariations: window.ElementSelector?.getSelectorVariations(element),
      info: window.DOMAnalyzer?.getElementInfo(element),
      timestamp: Date.now()
    };
    
    this.selectedElements.push(elementData);
    
    // Send to background script for coordination
    chrome.runtime.sendMessage({
      action: 'elementSelected',
      data: {
        tagName: element.tagName,
        id: element.id,
        className: element.className,
        selector: elementData.selector,
        selectorVariations: elementData.selectorVariations,
        info: elementData.info
      }
    });
    
    this.showNotification(`Element selected: ${element.tagName}${element.id ? '#' + element.id : ''}`, true);
    
    // Automatically deactivate picker after selection
    this.deactivateElementPicker();
  }

  highlightElement(element) {
    this.removeAllHighlights();
    
    if (window.ElementProcessor) {
      window.ElementProcessor.highlightElement(element);
    }
  }

  removeElementHighlight(element) {
    if (window.ElementProcessor) {
      window.ElementProcessor.removeHighlight(element);
    }
  }

  removeAllHighlights() {
    if (window.ElementProcessor) {
      window.ElementProcessor.removeAllHighlights();
    }
  }

  highlightElementBySelector(selector) {
    const element = document.querySelector(selector);
    if (element) {
      this.highlightElement(element);
    }
  }

  generateSelectorForElement(element) {
    if (window.ElementSelector) {
      return window.ElementSelector.generateSelector(element);
    }
    return null;
  }

  analyzePageElements() {
    if (window.DOMAnalyzer) {
      return window.DOMAnalyzer.analyzeFullPage();
    }
    return null;
  }

  getElementInfo(selector) {
    const element = document.querySelector(selector);
    if (element && window.DOMAnalyzer) {
      return window.DOMAnalyzer.getElementInfo(element);
    }
    return null;
  }

  testSelector(selector) {
    try {
      if (!selector || !selector.trim()) {
        return { error: 'No selector provided' };
      }
      
      const elements = document.querySelectorAll(selector);
      const details = Array.from(elements).slice(0, 10).map(element => {
        // Get text content, truncated to first 50 characters
        const textContent = element.textContent || element.innerText || '';
        const text = textContent.trim().substring(0, 50);
        
        return {
          tagName: element.tagName,
          id: element.id || '',
          className: element.className || '',
          text: text + (textContent.trim().length > 50 ? '...' : '')
        };
      });
      
      return { 
        elements: elements.length,
        success: true,
        details: details
      };
    } catch (error) {
      return { 
        error: error.message,
        success: false 
      };
    }
  }

  bulkExtractData(selectors) {
    if (!selectors || !Array.isArray(selectors)) {
      return { error: 'Invalid selectors provided' };
    }
    
    if (window.ElementProcessor) {
      return window.ElementProcessor.bulkExtractData(selectors, {
        includeText: true,
        includeAttributes: true,
        includePosition: false
      });
    }
    
    return { error: 'ElementProcessor not available' };
  }

  exportCurrentData() {
    return {
      selectedElements: this.selectedElements.map(item => ({
        selector: item.selector,
        info: item.info,
        timestamp: item.timestamp
      })),
      pageInfo: this.analyzePageElements(),
      timestamp: Date.now(),
      url: window.location.href,
      title: document.title
    };
  }

  showNotification(message, persistent = false) {
    this.hideNotification();
    
    const notification = document.createElement('div');
    notification.id = 'element-tool-notification';
    notification.innerHTML = `
      <div style="margin-bottom: 8px;">${message}</div>
      ${persistent ? '<div style="font-size: 12px; opacity: 0.8;">Click extension icon to see results</div>' : ''}
    `;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #2c3e50;
      color: white;
      padding: 12px 20px;
      border-radius: 6px;
      font-family: Arial, sans-serif;
      font-size: 14px;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      max-width: 300px;
      cursor: pointer;
    `;
    
    if (persistent) {
      notification.style.background = '#27ae60';
      notification.addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'openPopup' });
        this.hideNotification();
      });
    }
    
    document.body.appendChild(notification);
    
    if (!persistent) {
      setTimeout(() => this.hideNotification(), 3000);
    }
  }

  hideNotification() {
    const notification = document.getElementById('element-tool-notification');
    if (notification) {
      notification.remove();
    }
  }
}

if (!window.elementToolContent) {
  window.elementToolContent = new ElementToolContentScript();
}