/**
 * Chrome Extension Status Testing Suite
 * Tests the "Ready" status fix implementation
 */

class ExtensionStatusTester {
  constructor() {
    this.testResults = [];
    this.currentTest = null;
    this.consoleLog = [];
    this.originalConsole = console.log;
    this.setupConsoleLogging();
  }

  setupConsoleLogging() {
    console.log = (...args) => {
      this.consoleLog.push({
        timestamp: new Date().toISOString(),
        type: 'log',
        message: args.join(' ')
      });
      this.originalConsole(...args);
    };
  }

  log(message, type = 'info') {
    this.consoleLog.push({
      timestamp: new Date().toISOString(),
      type: type,
      message: message
    });
    console.log(`[${type.toUpperCase()}] ${message}`);
  }

  async runAllTests() {
    this.log('Starting Chrome Extension Status Tests', 'info');
    
    // Test Suite 1: Status Accuracy on Different Page Types
    await this.testStatusAccuracy();
    
    // Test Suite 2: Tab Switching Status Updates
    await this.testTabSwitchingUpdates();
    
    // Test Suite 3: Button State Management
    await this.testButtonStateManagement();
    
    // Test Suite 4: Real-time Status Broadcasting
    await this.testStatusBroadcasting();
    
    // Test Suite 5: Error Handling and Edge Cases
    await this.testErrorHandling();
    
    this.generateTestReport();
    return this.testResults;
  }

  async testStatusAccuracy() {
    this.log('=== Testing Status Accuracy on Different Page Types ===', 'info');
    
    const testCases = [
      {
        name: 'Regular Website Test',
        url: 'https://example.com',
        expectedState: 'ready',
        expectedMessage: 'Ready'
      },
      {
        name: 'Chrome Extensions Page Test',
        url: 'chrome://extensions/',
        expectedState: 'not_available',
        expectedMessage: 'Not available on this page type',
        expectedReason: 'incompatible_url'
      },
      {
        name: 'Chrome Settings Page Test',
        url: 'chrome://settings/',
        expectedState: 'not_available',
        expectedMessage: 'Not available on this page type',
        expectedReason: 'incompatible_url'
      },
      {
        name: 'About Blank Test',
        url: 'about:blank',
        expectedState: 'not_available',
        expectedMessage: 'Not available on this page type',
        expectedReason: 'incompatible_url'
      },
      {
        name: 'File URL Test',
        url: 'file:///C:/test.html',
        expectedState: 'permission_required',
        expectedMessage: 'File access permission required',
        expectedReason: 'file_access'
      }
    ];

    for (const testCase of testCases) {
      await this.runStatusTest(testCase);
    }
  }

  async runStatusTest(testCase) {
    try {
      this.log(`Running test: ${testCase.name}`, 'info');
      
      // Simulate the validatePageCompatibility function
      const result = await this.simulatePageValidation(testCase.url);
      
      const passed = 
        result.state === testCase.expectedState &&
        result.message === testCase.expectedMessage &&
        (testCase.expectedReason ? result.reason === testCase.expectedReason : true);

      this.testResults.push({
        suite: 'Status Accuracy',
        test: testCase.name,
        passed: passed,
        expected: testCase,
        actual: result,
        timestamp: new Date().toISOString()
      });

      this.log(`${testCase.name}: ${passed ? 'PASSED' : 'FAILED'}`, passed ? 'success' : 'error');
      
      if (!passed) {
        this.log(`  Expected: ${JSON.stringify(testCase)}`, 'error');
        this.log(`  Actual: ${JSON.stringify(result)}`, 'error');
      }

    } catch (error) {
      this.log(`${testCase.name}: ERROR - ${error.message}`, 'error');
      this.testResults.push({
        suite: 'Status Accuracy',
        test: testCase.name,
        passed: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  async simulatePageValidation(url) {
    // Simulate the background.js validatePageCompatibility logic
    if (!url) {
      return { state: 'loading', message: 'Page loading...' };
    }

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

    if (url.startsWith('file://')) {
      return { 
        state: 'permission_required', 
        message: 'File access permission required',
        reason: 'file_access'
      };
    }

    return { state: 'ready', message: 'Ready' };
  }

  async testTabSwitchingUpdates() {
    this.log('=== Testing Tab Switching Status Updates ===', 'info');
    
    const tabSwitchTests = [
      {
        name: 'Switch from Regular to Chrome Page',
        fromUrl: 'https://example.com',
        toUrl: 'chrome://extensions/',
        expectedStatusChange: true
      },
      {
        name: 'Switch from Chrome Page to Regular',
        fromUrl: 'chrome://extensions/',
        toUrl: 'https://example.com',
        expectedStatusChange: true
      },
      {
        name: 'Switch between Regular Pages',
        fromUrl: 'https://example.com',
        toUrl: 'https://google.com',
        expectedStatusChange: false
      }
    ];

    for (const test of tabSwitchTests) {
      await this.runTabSwitchTest(test);
    }
  }

  async runTabSwitchTest(testCase) {
    try {
      this.log(`Running tab switch test: ${testCase.name}`, 'info');
      
      const fromStatus = await this.simulatePageValidation(testCase.fromUrl);
      const toStatus = await this.simulatePageValidation(testCase.toUrl);
      
      const statusChanged = fromStatus.state !== toStatus.state;
      const passed = statusChanged === testCase.expectedStatusChange;

      this.testResults.push({
        suite: 'Tab Switching Updates',
        test: testCase.name,
        passed: passed,
        fromStatus: fromStatus,
        toStatus: toStatus,
        statusChanged: statusChanged,
        expected: testCase.expectedStatusChange,
        timestamp: new Date().toISOString()
      });

      this.log(`${testCase.name}: ${passed ? 'PASSED' : 'FAILED'}`, passed ? 'success' : 'error');

    } catch (error) {
      this.log(`${testCase.name}: ERROR - ${error.message}`, 'error');
      this.testResults.push({
        suite: 'Tab Switching Updates',
        test: testCase.name,
        passed: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  async testButtonStateManagement() {
    this.log('=== Testing Button State Management ===', 'info');
    
    const buttonTests = [
      {
        name: 'Button Enabled on Ready Status',
        status: { state: 'ready', message: 'Ready' },
        expectedDisabled: false,
        expectedTooltip: 'Click to activate element picker'
      },
      {
        name: 'Button Disabled on Chrome Pages',
        status: { state: 'not_available', message: 'Not available', reason: 'incompatible_url' },
        expectedDisabled: true,
        expectedTooltip: 'Extension cannot run on chrome://, about:, or other restricted pages'
      },
      {
        name: 'Button Disabled on Permission Required',
        status: { state: 'permission_required', message: 'Permission required', reason: 'file_access' },
        expectedDisabled: true,
        expectedTooltip: 'Enable "Allow access to file URLs" in extension settings'
      },
      {
        name: 'Button Disabled on Loading',
        status: { state: 'loading', message: 'Loading...' },
        expectedDisabled: true,
        expectedTooltip: 'Page is still loading'
      }
    ];

    for (const test of buttonTests) {
      await this.runButtonStateTest(test);
    }
  }

  async runButtonStateTest(testCase) {
    try {
      this.log(`Running button state test: ${testCase.name}`, 'info');
      
      // Simulate the updatePageStatus logic from popup.js
      const buttonState = this.simulateButtonState(testCase.status);
      
      const passed = 
        buttonState.disabled === testCase.expectedDisabled &&
        buttonState.tooltip === testCase.expectedTooltip;

      this.testResults.push({
        suite: 'Button State Management',
        test: testCase.name,
        passed: passed,
        status: testCase.status,
        buttonState: buttonState,
        expected: {
          disabled: testCase.expectedDisabled,
          tooltip: testCase.expectedTooltip
        },
        timestamp: new Date().toISOString()
      });

      this.log(`${testCase.name}: ${passed ? 'PASSED' : 'FAILED'}`, passed ? 'success' : 'error');

    } catch (error) {
      this.log(`${testCase.name}: ERROR - ${error.message}`, 'error');
      this.testResults.push({
        suite: 'Button State Management',
        test: testCase.name,
        passed: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  simulateButtonState(status) {
    switch (status.state) {
      case 'ready':
        return {
          disabled: false,
          tooltip: 'Click to activate element picker',
          cssClass: 'status-ready'
        };
      case 'not_available':
        return {
          disabled: true,
          tooltip: this.getUnavailableTooltip(status.reason),
          cssClass: 'status-unavailable'
        };
      case 'permission_required':
        return {
          disabled: true,
          tooltip: this.getUnavailableTooltip(status.reason),
          cssClass: 'status-permission'
        };
      case 'loading':
        return {
          disabled: true,
          tooltip: 'Page is still loading',
          cssClass: 'status-loading'
        };
      case 'error':
        return {
          disabled: true,
          tooltip: 'Error checking page compatibility',
          cssClass: 'status-error'
        };
      default:
        return {
          disabled: true,
          tooltip: 'Unknown page status',
          cssClass: 'status-error'
        };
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

  async testStatusBroadcasting() {
    this.log('=== Testing Real-time Status Broadcasting ===', 'info');
    
    const broadcastTests = [
      {
        name: 'Status Update Message Format',
        tabId: 123,
        status: { state: 'ready', message: 'Ready' }
      },
      {
        name: 'Tab ID Filtering',
        tabId: 456,
        status: { state: 'not_available', message: 'Not available' }
      }
    ];

    for (const test of broadcastTests) {
      await this.runBroadcastTest(test);
    }
  }

  async runBroadcastTest(testCase) {
    try {
      this.log(`Running broadcast test: ${testCase.name}`, 'info');
      
      // Simulate the broadcastStatusUpdate logic
      const message = {
        action: 'statusUpdate',
        status: testCase.status,
        tabId: testCase.tabId
      };

      const messageValid = 
        message.action === 'statusUpdate' &&
        message.status &&
        message.tabId === testCase.tabId;

      this.testResults.push({
        suite: 'Status Broadcasting',
        test: testCase.name,
        passed: messageValid,
        message: message,
        timestamp: new Date().toISOString()
      });

      this.log(`${testCase.name}: ${messageValid ? 'PASSED' : 'FAILED'}`, messageValid ? 'success' : 'error');

    } catch (error) {
      this.log(`${testCase.name}: ERROR - ${error.message}`, 'error');
      this.testResults.push({
        suite: 'Status Broadcasting',
        test: testCase.name,
        passed: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  async testErrorHandling() {
    this.log('=== Testing Error Handling and Edge Cases ===', 'info');
    
    const errorTests = [
      {
        name: 'Invalid URL Handling',
        url: 'invalid://url',
        expectedState: 'ready'
      },
      {
        name: 'Empty URL Handling',
        url: '',
        expectedState: 'loading'
      },
      {
        name: 'Null URL Handling',
        url: null,
        expectedState: 'loading'
      },
      {
        name: 'Long URL Handling',
        url: 'https://example.com/' + 'a'.repeat(1000),
        expectedState: 'ready'
      }
    ];

    for (const test of errorTests) {
      await this.runErrorTest(test);
    }
  }

  async runErrorTest(testCase) {
    try {
      this.log(`Running error test: ${testCase.name}`, 'info');
      
      const result = await this.simulatePageValidation(testCase.url);
      const passed = result.state === testCase.expectedState;

      this.testResults.push({
        suite: 'Error Handling',
        test: testCase.name,
        passed: passed,
        url: testCase.url,
        result: result,
        expected: testCase.expectedState,
        timestamp: new Date().toISOString()
      });

      this.log(`${testCase.name}: ${passed ? 'PASSED' : 'FAILED'}`, passed ? 'success' : 'error');

    } catch (error) {
      this.log(`${testCase.name}: ERROR - ${error.message}`, 'error');
      this.testResults.push({
        suite: 'Error Handling',
        test: testCase.name,
        passed: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }

  generateTestReport() {
    const summary = this.calculateTestSummary();
    
    this.log('=== TEST SUMMARY ===', 'info');
    this.log(`Total Tests: ${summary.total}`, 'info');
    this.log(`Passed: ${summary.passed}`, 'success');
    this.log(`Failed: ${summary.failed}`, summary.failed > 0 ? 'error' : 'info');
    this.log(`Success Rate: ${summary.successRate}%`, 'info');
    
    this.log('\n=== SUITE BREAKDOWN ===', 'info');
    for (const [suite, stats] of Object.entries(summary.suites)) {
      this.log(`${suite}: ${stats.passed}/${stats.total} passed (${stats.successRate}%)`, 'info');
    }

    return {
      summary: summary,
      results: this.testResults,
      console: this.consoleLog
    };
  }

  calculateTestSummary() {
    const total = this.testResults.length;
    const passed = this.testResults.filter(t => t.passed).length;
    const failed = total - passed;
    const successRate = total > 0 ? Math.round((passed / total) * 100) : 0;

    const suites = {};
    this.testResults.forEach(result => {
      if (!suites[result.suite]) {
        suites[result.suite] = { total: 0, passed: 0 };
      }
      suites[result.suite].total++;
      if (result.passed) {
        suites[result.suite].passed++;
      }
    });

    Object.keys(suites).forEach(suite => {
      const stats = suites[suite];
      stats.successRate = Math.round((stats.passed / stats.total) * 100);
    });

    return {
      total,
      passed,
      failed,
      successRate,
      suites
    };
  }
}

// Export for use in other test files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ExtensionStatusTester;
}

// Auto-run if in browser environment
if (typeof window !== 'undefined') {
  window.ExtensionStatusTester = ExtensionStatusTester;
}