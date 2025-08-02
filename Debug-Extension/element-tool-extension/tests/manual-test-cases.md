# Manual Test Cases for Chrome Extension Status Fix

## Test Environment Setup

Before running these tests, ensure:
1. Extension is loaded in Chrome (Developer mode)
2. Extension has necessary permissions
3. Multiple tabs open for testing

## Test Suite 1: Status Accuracy on Different Page Types

### Test 1.1: Regular Website
**URL**: `https://example.com`
**Expected Behavior**:
- Status text: "Ready"
- Status color: Green
- Button enabled: Yes
- Button tooltip: "Click to activate element picker"

**Steps**:
1. Navigate to https://example.com
2. Open extension popup
3. Verify status text and color
4. Verify button state
5. Hover over button to check tooltip

**Pass/Fail Criteria**: ✅ All expectations met

---

### Test 1.2: Chrome Extensions Page  
**URL**: `chrome://extensions/`
**Expected Behavior**:
- Status text: "Not available on this page type"
- Status color: Red
- Button enabled: No
- Button tooltip: "Extension cannot run on chrome://, about:, or other restricted pages"

**Steps**:
1. Navigate to chrome://extensions/
2. Open extension popup
3. Verify status text and color
4. Verify button is disabled
5. Hover over button to check tooltip

**Pass/Fail Criteria**: ✅ All expectations met

---

### Test 1.3: Chrome Settings Page
**URL**: `chrome://settings/`
**Expected Behavior**:
- Status text: "Not available on this page type"
- Status color: Red
- Button enabled: No
- Button tooltip: "Extension cannot run on chrome://, about:, or other restricted pages"

**Steps**:
1. Navigate to chrome://settings/
2. Open extension popup
3. Verify status text and color
4. Verify button is disabled
5. Hover over button to check tooltip

**Pass/Fail Criteria**: ✅ All expectations met

---

### Test 1.4: About Blank Page
**URL**: `about:blank`
**Expected Behavior**:
- Status text: "Not available on this page type"
- Status color: Red
- Button enabled: No
- Button tooltip: "Extension cannot run on chrome://, about:, or other restricted pages"

**Steps**:
1. Navigate to about:blank
2. Open extension popup
3. Verify status text and color
4. Verify button is disabled
5. Hover over button to check tooltip

**Pass/Fail Criteria**: ✅ All expectations met

---

### Test 1.5: File URL (if file access enabled)
**URL**: `file:///path/to/local/file.html`
**Expected Behavior**:
- If file access enabled: Status "Ready", button enabled
- If file access disabled: Status "File access permission required", button disabled

**Steps**:
1. Create a local HTML file
2. Open it in browser (file:// URL)
3. Open extension popup
4. Verify status based on file access setting

**Pass/Fail Criteria**: ✅ Behavior matches file access setting

---

## Test Suite 2: Tab Switching Status Updates

### Test 2.1: Switch from Regular to Chrome Page
**Setup**: Two tabs - one with regular website, one with chrome://extensions/

**Steps**:
1. Open tab with https://example.com
2. Open extension popup, verify "Ready" status
3. Switch to chrome://extensions/ tab
4. Open extension popup, verify "Not available" status
5. Keep popup open and switch back to regular tab
6. Verify status updates to "Ready"

**Expected**: Status updates correctly when switching tabs
**Pass/Fail Criteria**: ✅ Status updates in real-time

---

### Test 2.2: Multiple Tab Context
**Setup**: Multiple tabs with different page types

**Steps**:
1. Open tabs: regular website, chrome://settings/, another regular website
2. Switch between tabs while keeping popup open
3. Verify status updates for each tab
4. Check that tabId filtering works correctly

**Expected**: Status always reflects current active tab
**Pass/Fail Criteria**: ✅ Accurate status per tab

---

## Test Suite 3: Button State Management

### Test 3.1: Button Click on Ready State
**Setup**: Tab with regular website, "Ready" status

**Steps**:
1. Verify button is enabled
2. Click "Pick Element" button
3. Verify element picker activates
4. Verify status updates to show picker active

**Expected**: Button works and provides feedback
**Pass/Fail Criteria**: ✅ Element picker activates successfully

---

### Test 3.2: Button Click on Disabled State
**Setup**: Tab with chrome://extensions/, "Not available" status

**Steps**:
1. Verify button is disabled
2. Attempt to click button
3. Verify no action occurs
4. Verify tooltip shows helpful message

**Expected**: Button prevents action and shows tooltip
**Pass/Fail Criteria**: ✅ No unwanted activation

---

### Test 3.3: Button Visual Feedback
**Setup**: Various page types

**Steps**:
1. Test button appearance on different status states
2. Verify CSS classes applied correctly
3. Check button styling matches status
4. Test hover states

**Expected**: Clear visual indication of button state
**Pass/Fail Criteria**: ✅ Visual feedback matches functionality

---

## Test Suite 4: Real-time Status Broadcasting

### Test 4.1: Background to Popup Communication
**Setup**: Open popup while navigating

**Steps**:
1. Open popup on regular website
2. Navigate to chrome://extensions/ in same tab
3. Verify popup receives status update message
4. Check message format and content

**Expected**: Popup updates without refresh
**Pass/Fail Criteria**: ✅ Real-time updates work

---

### Test 4.2: Multiple Interface Support
**Setup**: Both popup and sidepanel open (if supported)

**Steps**:
1. Open popup on regular website
2. Open sidepanel
3. Navigate to restricted page
4. Verify both interfaces update

**Expected**: All interfaces receive updates
**Pass/Fail Criteria**: ✅ Broadcast to all active interfaces

---

## Test Suite 5: Error Handling and Edge Cases

### Test 5.1: Page Loading State
**Setup**: Slow-loading website

**Steps**:
1. Navigate to slow-loading site
2. Open popup during loading
3. Verify "Loading..." status shown
4. Wait for page completion
5. Verify status updates to "Ready"

**Expected**: Graceful handling of loading states
**Pass/Fail Criteria**: ✅ Loading state handled correctly

---

### Test 5.2: Network Error Pages
**Setup**: Navigate to non-existent domain

**Steps**:
1. Navigate to http://nonexistent-domain-test.com
2. Open popup on network error page
3. Verify appropriate status shown
4. Check error handling

**Expected**: No extension errors, appropriate status
**Pass/Fail Criteria**: ✅ Error pages handled gracefully

---

### Test 5.3: Content Security Policy Pages
**Setup**: Page with strict CSP

**Steps**:
1. Find page with restrictive CSP
2. Try to activate extension
3. Verify appropriate error handling
4. Check status indicates injection failure

**Expected**: CSP restrictions detected and handled
**Pass/Fail Criteria**: ✅ CSP issues handled gracefully

---

## Test Suite 6: Performance and Memory

### Test 6.1: Memory Leaks
**Steps**:
1. Open/close popup repeatedly (50+ times)
2. Switch tabs frequently with popup open
3. Monitor memory usage in Chrome task manager
4. Check for memory growth

**Expected**: No significant memory leaks
**Pass/Fail Criteria**: ✅ Memory usage stable

---

### Test 6.2: Status Check Performance
**Steps**:
1. Time status checks on various page types
2. Monitor network requests
3. Check for unnecessary API calls
4. Verify caching works

**Expected**: Fast status checks, minimal overhead
**Pass/Fail Criteria**: ✅ Performance acceptable

---

## Test Results Template

| Test ID | Test Name | Status | Notes | Timestamp |
|---------|-----------|--------|-------|-----------|
| 1.1 | Regular Website | ⏳ | | |
| 1.2 | Chrome Extensions | ⏳ | | |
| 1.3 | Chrome Settings | ⏳ | | |
| 1.4 | About Blank | ⏳ | | |
| 1.5 | File URL | ⏳ | | |
| 2.1 | Tab Switching | ⏳ | | |
| 2.2 | Multiple Tabs | ⏳ | | |
| 3.1 | Button Ready | ⏳ | | |
| 3.2 | Button Disabled | ⏳ | | |
| 3.3 | Visual Feedback | ⏳ | | |
| 4.1 | Status Broadcasting | ⏳ | | |
| 4.2 | Multiple Interfaces | ⏳ | | |
| 5.1 | Loading State | ⏳ | | |
| 5.2 | Network Errors | ⏳ | | |
| 5.3 | CSP Restrictions | ⏳ | | |
| 6.1 | Memory Leaks | ⏳ | | |
| 6.2 | Performance | ⏳ | | |

**Legend**: ✅ Pass | ❌ Fail | ⏳ Pending | ⚠️ Partial

## Issues Found

Document any issues discovered during testing:

### Issue Template
**Issue ID**: 
**Test**: 
**Description**: 
**Severity**: High/Medium/Low
**Steps to Reproduce**: 
**Expected Behavior**: 
**Actual Behavior**: 
**Environment**: 
**Screenshots**: 

## Test Summary

**Total Tests**: 17
**Passed**: ___
**Failed**: ___
**Success Rate**: ___%

**Overall Assessment**: 
**Recommendations**: 
**Next Steps**: 