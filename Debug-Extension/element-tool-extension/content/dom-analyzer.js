class DOMAnalyzer {
  static analyzeFullPage() {
    const startTime = performance.now();
    
    const analysis = {
      pageInfo: this.getPageInfo(),
      domStats: this.getDOMStatistics(),
      elements: this.getAllElements(),
      forms: this.analyzeForms(),
      links: this.analyzeLinks(),
      images: this.analyzeImages(),
      scripts: this.analyzeScripts(),
      styles: this.analyzeStyles(),
      accessibility: this.analyzeAccessibility(),
      performance: {
        analysisTime: 0,
        elementCount: 0
      }
    };
    
    analysis.performance.analysisTime = performance.now() - startTime;
    analysis.performance.elementCount = analysis.elements.length;
    
    return analysis;
  }

  static getPageInfo() {
    return {
      url: window.location.href,
      title: document.title,
      doctype: document.doctype ? document.doctype.name : 'html',
      lang: document.documentElement.lang || 'not specified',
      charset: document.charset || document.characterSet,
      viewport: this.getViewportInfo(),
      meta: this.getMetaTags(),
      readyState: document.readyState,
      referrer: document.referrer,
      lastModified: document.lastModified
    };
  }

  static getViewportInfo() {
    const viewport = document.querySelector('meta[name="viewport"]');
    return {
      content: viewport ? viewport.content : 'not found',
      width: window.innerWidth,
      height: window.innerHeight,
      devicePixelRatio: window.devicePixelRatio
    };
  }

  static getMetaTags() {
    const metaTags = [];
    document.querySelectorAll('meta').forEach(meta => {
      const name = meta.name || meta.property || meta.httpEquiv;
      if (name) {
        metaTags.push({
          name: name,
          content: meta.content
        });
      }
    });
    return metaTags;
  }

  static getDOMStatistics() {
    const allElements = document.querySelectorAll('*');
    const stats = {
      totalElements: allElements.length,
      byTagName: {},
      depthStats: this.getDepthStatistics(),
      withId: 0,
      withClass: 0,
      withDataAttributes: 0,
      hidden: 0,
      emptyElements: 0
    };

    allElements.forEach(element => {
      const tagName = element.tagName.toLowerCase();
      stats.byTagName[tagName] = (stats.byTagName[tagName] || 0) + 1;
      
      if (element.id) stats.withId++;
      if (element.className) stats.withClass++;
      if (this.hasDataAttributes(element)) stats.withDataAttributes++;
      if (this.isHidden(element)) stats.hidden++;
      if (this.isEmpty(element)) stats.emptyElements++;
    });

    return stats;
  }

  static getDepthStatistics() {
    let maxDepth = 0;
    let totalDepth = 0;
    let elementCount = 0;

    const traverse = (element, depth = 0) => {
      maxDepth = Math.max(maxDepth, depth);
      totalDepth += depth;
      elementCount++;

      Array.from(element.children).forEach(child => {
        traverse(child, depth + 1);
      });
    };

    traverse(document.documentElement);

    return {
      maxDepth,
      averageDepth: totalDepth / elementCount,
      elementCount
    };
  }

  static getAllElements() {
    const elements = [];
    const allElements = document.querySelectorAll('*');
    
    allElements.forEach((element, index) => {
      if (index < 1000) {
        elements.push(this.getElementInfo(element));
      }
    });
    
    return elements;
  }

  static getElementInfo(element) {
    return {
      tagName: element.tagName.toLowerCase(),
      id: element.id || null,
      className: element.className || null,
      classes: element.classList ? Array.from(element.classList) : [],
      attributes: this.getElementAttributes(element),
      text: this.getElementText(element),
      position: this.getElementPosition(element),
      dimensions: this.getElementDimensions(element),
      visibility: this.getVisibilityInfo(element),
      selector: window.ElementSelector ? window.ElementSelector.generateOptimalSelector(element) : null,
      xpath: this.generateXPath(element),
      hierarchy: this.getElementHierarchy(element),
      children: element.children.length,
      hasDataAttributes: this.hasDataAttributes(element),
      isFormElement: this.isFormElement(element),
      isInteractive: this.isInteractive(element),
      accessibility: this.getAccessibilityInfo(element)
    };
  }

  static getElementAttributes(element) {
    const attributes = {};
    Array.from(element.attributes).forEach(attr => {
      attributes[attr.name] = attr.value;
    });
    return attributes;
  }

  static getElementText(element) {
    const directText = Array.from(element.childNodes)
      .filter(node => node.nodeType === Node.TEXT_NODE)
      .map(node => node.textContent.trim())
      .join(' ')
      .trim();
    
    return {
      direct: directText,
      full: element.textContent?.trim() || '',
      innerText: element.innerText?.trim() || ''
    };
  }

  static getElementPosition(element) {
    const rect = element.getBoundingClientRect();
    return {
      top: rect.top,
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
      x: rect.x,
      y: rect.y,
      inViewport: this.isInViewport(element)
    };
  }

  static getElementDimensions(element) {
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    
    return {
      width: rect.width,
      height: rect.height,
      offsetWidth: element.offsetWidth,
      offsetHeight: element.offsetHeight,
      clientWidth: element.clientWidth,
      clientHeight: element.clientHeight,
      scrollWidth: element.scrollWidth,
      scrollHeight: element.scrollHeight,
      computedStyle: {
        display: style.display,
        position: style.position,
        visibility: style.visibility,
        opacity: style.opacity
      }
    };
  }

  static getVisibilityInfo(element) {
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    
    return {
      isVisible: style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0',
      isInDOM: document.contains(element),
      hasSize: rect.width > 0 && rect.height > 0,
      isInViewport: this.isInViewport(element),
      computedDisplay: style.display,
      computedVisibility: style.visibility,
      computedOpacity: style.opacity
    };
  }

  static getElementHierarchy(element) {
    const path = [];
    let current = element;
    
    while (current && current !== document) {
      path.unshift({
        tagName: current.tagName ? current.tagName.toLowerCase() : 'unknown',
        id: current.id || null,
        className: current.className || null
      });
      current = current.parentElement;
    }
    
    return path;
  }

  static getAccessibilityInfo(element) {
    return {
      role: element.getAttribute('role') || null,
      ariaLabel: element.getAttribute('aria-label') || null,
      ariaLabelledBy: element.getAttribute('aria-labelledby') || null,
      ariaDescribedBy: element.getAttribute('aria-describedby') || null,
      tabIndex: element.tabIndex,
      isFocusable: this.isFocusable(element),
      hasAriaAttributes: this.hasAriaAttributes(element)
    };
  }

  static analyzeForms() {
    const forms = [];
    document.querySelectorAll('form').forEach(form => {
      const formData = {
        id: form.id || null,
        name: form.name || null,
        method: form.method || 'get',
        action: form.action || '',
        enctype: form.enctype || '',
        fields: [],
        selector: window.ElementSelector ? window.ElementSelector.generateOptimalSelector(form) : null
      };

      form.querySelectorAll('input, select, textarea').forEach(field => {
        formData.fields.push({
          type: field.type || field.tagName.toLowerCase(),
          name: field.name || null,
          id: field.id || null,
          required: field.required,
          placeholder: field.placeholder || null,
          value: field.value || null
        });
      });

      forms.push(formData);
    });
    
    return forms;
  }

  static analyzeLinks() {
    const links = [];
    document.querySelectorAll('a[href]').forEach(link => {
      links.push({
        href: link.href,
        text: link.textContent?.trim() || '',
        title: link.title || null,
        target: link.target || null,
        rel: link.rel || null,
        isExternal: this.isExternalLink(link.href),
        selector: window.ElementSelector ? window.ElementSelector.generateOptimalSelector(link) : null
      });
    });
    
    return links;
  }

  static analyzeImages() {
    const images = [];
    document.querySelectorAll('img').forEach(img => {
      images.push({
        src: img.src,
        alt: img.alt || null,
        title: img.title || null,
        width: img.width,
        height: img.height,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        loading: img.loading || null,
        isLoaded: img.complete,
        selector: window.ElementSelector ? window.ElementSelector.generateOptimalSelector(img) : null
      });
    });
    
    return images;
  }

  static analyzeScripts() {
    const scripts = [];
    document.querySelectorAll('script').forEach(script => {
      scripts.push({
        src: script.src || null,
        type: script.type || 'text/javascript',
        async: script.async,
        defer: script.defer,
        hasInlineContent: !script.src && script.textContent.trim().length > 0,
        contentLength: script.textContent.length
      });
    });
    
    return scripts;
  }

  static analyzeStyles() {
    const styles = [];
    
    document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
      styles.push({
        type: 'external',
        href: link.href,
        media: link.media || 'all'
      });
    });
    
    document.querySelectorAll('style').forEach(style => {
      styles.push({
        type: 'inline',
        contentLength: style.textContent.length,
        media: style.media || 'all'
      });
    });
    
    return styles;
  }

  static analyzeAccessibility() {
    const issues = [];
    
    document.querySelectorAll('img:not([alt])').forEach(img => {
      issues.push({
        type: 'missing-alt',
        element: 'img',
        selector: window.ElementSelector ? window.ElementSelector.generateOptimalSelector(img) : null,
        severity: 'error'
      });
    });
    
    document.querySelectorAll('input:not([label]):not([aria-label]):not([aria-labelledby])').forEach(input => {
      if (input.type !== 'hidden' && input.type !== 'submit' && input.type !== 'button') {
        issues.push({
          type: 'missing-label',
          element: 'input',
          selector: window.ElementSelector ? window.ElementSelector.generateOptimalSelector(input) : null,
          severity: 'error'
        });
      }
    });
    
    return {
      issues,
      summary: {
        totalIssues: issues.length,
        errors: issues.filter(issue => issue.severity === 'error').length,
        warnings: issues.filter(issue => issue.severity === 'warning').length
      }
    };
  }

  static hasDataAttributes(element) {
    return Array.from(element.attributes).some(attr => attr.name.startsWith('data-'));
  }

  static hasAriaAttributes(element) {
    return Array.from(element.attributes).some(attr => attr.name.startsWith('aria-'));
  }

  static isHidden(element) {
    const style = window.getComputedStyle(element);
    return style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0';
  }

  static isEmpty(element) {
    return element.children.length === 0 && element.textContent.trim() === '';
  }

  static isFormElement(element) {
    const formElements = ['input', 'select', 'textarea', 'button', 'fieldset', 'legend', 'label'];
    return formElements.includes(element.tagName.toLowerCase());
  }

  static isInteractive(element) {
    const interactiveElements = ['a', 'button', 'input', 'select', 'textarea'];
    return interactiveElements.includes(element.tagName.toLowerCase()) || 
           element.getAttribute('onclick') !== null ||
           element.getAttribute('role') === 'button';
  }

  static isFocusable(element) {
    return element.tabIndex >= 0 || 
           ['input', 'select', 'textarea', 'button', 'a'].includes(element.tagName.toLowerCase());
  }

  static isInViewport(element) {
    const rect = element.getBoundingClientRect();
    return rect.top >= 0 && 
           rect.left >= 0 && 
           rect.bottom <= window.innerHeight && 
           rect.right <= window.innerWidth;
  }

  static isExternalLink(href) {
    try {
      const url = new URL(href, window.location.origin);
      return url.hostname !== window.location.hostname;
    } catch {
      return false;
    }
  }

  static generateXPath(element) {
    const path = [];
    let current = element;
    
    while (current && current.nodeType === Node.ELEMENT_NODE) {
      const tagName = current.tagName.toLowerCase();
      let index = 1;
      let sibling = current.previousElementSibling;
      
      while (sibling) {
        if (sibling.tagName === current.tagName) {
          index++;
        }
        sibling = sibling.previousElementSibling;
      }
      
      path.unshift(`${tagName}[${index}]`);
      current = current.parentElement;
    }
    
    return `/${path.join('/')}`;
  }

  static exportAnalysis(format = 'json') {
    const analysis = this.analyzeFullPage();
    
    switch (format) {
      case 'json':
        return JSON.stringify(analysis, null, 2);
      case 'csv':
        return this.convertToCSV(analysis.elements);
      case 'summary':
        return this.generateSummaryReport(analysis);
      default:
        return analysis;
    }
  }

  static convertToCSV(elements) {
    if (elements.length === 0) return '';
    
    const headers = ['tagName', 'id', 'className', 'text.direct', 'selector', 'isVisible'];
    const rows = elements.map(el => [
      el.tagName,
      el.id || '',
      el.className || '',
      el.text.direct || '',
      el.selector || '',
      el.visibility.isVisible
    ]);
    
    return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
  }

  static generateSummaryReport(analysis) {
    return `
DOM Analysis Summary
===================
URL: ${analysis.pageInfo.url}
Title: ${analysis.pageInfo.title}
Total Elements: ${analysis.domStats.totalElements}
Max Depth: ${analysis.domStats.depthStats.maxDepth}
Forms: ${analysis.forms.length}
Links: ${analysis.links.length}
Images: ${analysis.images.length}
Accessibility Issues: ${analysis.accessibility.summary.totalIssues}
Analysis Time: ${analysis.performance.analysisTime.toFixed(2)}ms
    `.trim();
  }
}

window.DOMAnalyzer = DOMAnalyzer;