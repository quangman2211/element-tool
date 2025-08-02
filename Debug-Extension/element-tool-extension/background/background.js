class ExtensionStateManager {
  constructor() {
    this.selectedElements = new Map();
    this.activeInterface = null;
    this.pendingData = null;
    this.interfaces = {
      popup: new Set(),
      sidePanel: new Set()
    };
    this.tabStatusCache = new Map();
    this.initializeTabMonitoring();
  }

  setActiveInterface(type, tabId) {
    this.activeInterface = { type, tabId };
    if (type === 'popup') {
      this.interfaces.popup.add(tabId);
    } else if (type === 'sidePanel') {
      this.interfaces.sidePanel.add(tabId);
    }
  }

  removeInterface(type, tabId) {
    if (type === 'popup') {
      this.interfaces.popup.delete(tabId);
    } else if (type === 'sidePanel') {
      this.interfaces.sidePanel.delete(tabId);
    }
    
    if (this.activeInterface && this.activeInterface.tabId === tabId) {
      this.activeInterface = null;
    }
  }

  storeElementData(data) {
    this.pendingData = data;
    this.broadcastToActiveInterfaces('elementSelectedData', data);
  }

  getPendingData() {
    return this.pendingData;
  }

  clearPendingData() {
    this.pendingData = null;
  }

  broadcastToActiveInterfaces(action, data) {
    [...this.interfaces.popup, ...this.interfaces.sidePanel].forEach(tabId => {
      chrome.tabs.sendMessage(tabId, { action, data }).catch(() => {});
    });
  }

  hasSidePanelSupport() {
    return typeof chrome.sidePanel !== 'undefined';
  }

  initializeTabMonitoring() {
    // Monitor tab updates for status changes
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete' || changeInfo.url) {
        this.updateTabStatus(tabId, tab.url);
      }
    });

    // Monitor tab activation for status updates
    chrome.tabs.onActivated.addListener(async (activeInfo) => {
      const tab = await chrome.tabs.get(activeInfo.tabId);
      this.updateTabStatus(activeInfo.tabId, tab.url);
    });
  }

  async updateTabStatus(tabId, url) {
    const status = await this.validatePageCompatibility(tabId, url);
    this.tabStatusCache.set(tabId, status);
    
    // Broadcast status to active interfaces
    this.broadcastStatusUpdate(tabId, status);
  }

  async validatePageCompatibility(tabId, url) {
    if (!url) {
      return { state: 'loading', message: 'Page loading...' };
    }

    // Check for incompatible URL patterns
    const incompatiblePatterns = [
      /^chrome:\/\//,
      /^chrome-extension:\/\//,
      /^about:/,
      /^javascript:/,
      /^data:/,
      /^moz-extension:\/\//,
      /^safari-extension:\/\//
    ];

    for (const pattern of incompatiblePatterns) {
      if (pattern.test(url)) {
        return { 
          state: 'not_available', 
          message: 'Not available on this page type',
          reason: 'incompatible_url'
        };
      }
    }

    // Check for file:// URLs (may need special permission)
    if (url.startsWith('file://')) {
      try {
        await chrome.tabs.sendMessage(tabId, { action: 'ping' });
        return { state: 'ready', message: 'Ready' };
      } catch (error) {
        return { 
          state: 'permission_required', 
          message: 'File access permission required',
          reason: 'file_access'
        };
      }
    }

    // Check if content script is accessible
    try {
      await chrome.tabs.sendMessage(tabId, { action: 'ping' });
      return { state: 'ready', message: 'Ready' };
    } catch (error) {
      // Content script not accessible, try to inject
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tabId },
          function: () => { /* Minimal injection test */ }
        });
        return { state: 'ready', message: 'Ready' };
      } catch (injectionError) {
        return { 
          state: 'not_available', 
          message: 'Extension cannot access this page',
          reason: 'injection_failed'
        };
      }
    }
  }

  broadcastStatusUpdate(tabId, status) {
    // Send status update to all active interfaces via runtime message
    // Both popup and sidepanel listen for runtime messages
    if (this.interfaces.popup.size > 0 || this.interfaces.sidePanel.size > 0) {
      chrome.runtime.sendMessage({
        action: 'statusUpdate',
        status: status,
        tabId: tabId
      }).catch(() => {});
    }
  }

  async getTabStatus(tabId) {
    if (this.tabStatusCache.has(tabId)) {
      return this.tabStatusCache.get(tabId);
    }
    
    const tab = await chrome.tabs.get(tabId);
    const status = await this.validatePageCompatibility(tabId, tab.url);
    this.tabStatusCache.set(tabId, status);
    return status;
  }
}

const stateManager = new ExtensionStateManager();

chrome.runtime.onInstalled.addListener(() => {
  console.log('Element Tool Extension installed');
});

chrome.action.onClicked.addListener(async (tab) => {
  if (stateManager.hasSidePanelSupport()) {
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId });
      console.log('Side panel opened');
    } catch (error) {
      console.log('Side panel failed, falling back to script injection');
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        function: initializeElementTool
      });
    }
  } else {
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: initializeElementTool
    });
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getTabInfo') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        sendResponse({
          url: tabs[0].url,
          title: tabs[0].title,
          tabId: tabs[0].id
        });
      }
    });
    return true;
  }
  
  if (request.action === 'popupOpened') {
    stateManager.setActiveInterface('popup', request.tabId);
    const pendingData = stateManager.getPendingData();
    sendResponse({ pendingData });
    return true;
  }
  
  if (request.action === 'popupClosed') {
    stateManager.removeInterface('popup', sender.tab?.id);
    sendResponse({ success: true });
    return true;
  }
  
  if (request.action === 'sidePanelOpened') {
    stateManager.setActiveInterface('sidePanel', request.tabId);
    const pendingData = stateManager.getPendingData();
    sendResponse({ pendingData });
    return true;
  }
  
  if (request.action === 'sidePanelClosed') {
    stateManager.removeInterface('sidePanel', sender.tab?.id);
    sendResponse({ success: true });
    return true;
  }
  
  if (request.action === 'elementSelected') {
    stateManager.storeElementData(request.data);
    sendResponse({ success: true });
    return true;
  }
  
  if (request.action === 'switchToPopup') {
    if (stateManager.hasSidePanelSupport()) {
      chrome.sidePanel.setOptions({
        enabled: false,
        tabId: sender.tab?.id
      }).then(() => {
        chrome.action.openPopup();
      }).catch(console.error);
    }
    sendResponse({ success: true });
    return true;
  }
  
  if (request.action === 'executeContentScript') {
    chrome.scripting.executeScript({
      target: { tabId: request.tabId },
      function: request.function,
      args: request.args || []
    }, (results) => {
      sendResponse(results);
    });
    return true;
  }
  
  if (request.action === 'highlightElement') {
    chrome.tabs.sendMessage(sender.tab.id, {
      action: 'highlightElement',
      selector: request.selector
    });
  }
  
  if (request.action === 'removeHighlight') {
    chrome.tabs.sendMessage(sender.tab.id, {
      action: 'removeHighlight'
    });
  }
  
  if (request.action === 'checkSidePanelSupport') {
    sendResponse({ 
      supported: stateManager.hasSidePanelSupport() 
    });
    return true;
  }
  
  if (request.action === 'getTabStatus') {
    stateManager.getTabStatus(request.tabId).then(status => {
      sendResponse({ status });
    }).catch(error => {
      sendResponse({ 
        status: { 
          state: 'error', 
          message: 'Error checking page status',
          reason: 'unknown_error'
        }
      });
    });
    return true;
  }
});

function initializeElementTool() {
  if (window.elementToolInitialized) {
    return;
  }
  
  window.elementToolInitialized = true;
  
  const elementTool = {
    isActive: false,
    
    toggle() {
      this.isActive = !this.isActive;
      if (this.isActive) {
        this.activate();
      } else {
        this.deactivate();
      }
    },
    
    activate() {
      document.body.style.cursor = 'crosshair';
      document.addEventListener('click', this.handleClick, true);
      document.addEventListener('mouseover', this.handleMouseOver, true);
      document.addEventListener('mouseout', this.handleMouseOut, true);
    },
    
    deactivate() {
      document.body.style.cursor = '';
      document.removeEventListener('click', this.handleClick, true);
      document.removeEventListener('mouseover', this.handleMouseOver, true);
      document.removeEventListener('mouseout', this.handleMouseOut, true);
      this.removeHighlight();
    },
    
    handleClick(e) {
      e.preventDefault();
      e.stopPropagation();
      
      const element = e.target;
      const selector = window.ElementSelector?.generateSelector(element);
      
      console.log('Selected element:', element);
      console.log('Generated selector:', selector);
      
      chrome.runtime.sendMessage({
        action: 'elementSelected',
        element: {
          tagName: element.tagName,
          id: element.id,
          className: element.className,
          selector: selector
        }
      });
    },
    
    handleMouseOver(e) {
      this.highlightElement(e.target);
    },
    
    handleMouseOut(e) {
      this.removeHighlight();
    },
    
    highlightElement(element) {
      this.removeHighlight();
      element.style.outline = '2px solid #ff6b6b';
      element.style.backgroundColor = 'rgba(255, 107, 107, 0.1)';
      this.highlightedElement = element;
    },
    
    removeHighlight() {
      if (this.highlightedElement) {
        this.highlightedElement.style.outline = '';
        this.highlightedElement.style.backgroundColor = '';
        this.highlightedElement = null;
      }
    }
  };
  
  window.elementTool = elementTool;
}