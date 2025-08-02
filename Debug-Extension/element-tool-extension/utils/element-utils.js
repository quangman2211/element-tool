class ElementUtils {
  static getElementPath(element) {
    const path = [];
    let current = element;

    while (current && current !== document.documentElement) {
      const step = {
        tagName: current.tagName ? current.tagName.toLowerCase() : 'unknown',
        id: current.id || null,
        className: current.className || null,
        index: this.getElementIndex(current)
      };
      path.unshift(step);
      current = current.parentElement;
    }

    return path;
  }

  static getElementIndex(element) {
    if (!element.parentElement) return 0;
    
    const siblings = Array.from(element.parentElement.children);
    return siblings.indexOf(element);
  }

  static getElementDepth(element) {
    let depth = 0;
    let current = element;

    while (current && current !== document.documentElement) {
      depth++;
      current = current.parentElement;
    }

    return depth;
  }

  static getElementSiblings(element) {
    if (!element.parentElement) return [];
    
    return Array.from(element.parentElement.children)
      .filter(sibling => sibling !== element);
  }

  static getElementChildren(element, options = {}) {
    const { 
      includeTextNodes = false,
      filterHidden = false,
      maxDepth = null,
      currentDepth = 0 
    } = options;

    if (maxDepth !== null && currentDepth >= maxDepth) {
      return [];
    }

    let children = includeTextNodes 
      ? Array.from(element.childNodes)
      : Array.from(element.children);

    if (filterHidden) {
      children = children.filter(child => {
        if (child.nodeType === Node.TEXT_NODE) return true;
        const style = window.getComputedStyle(child);
        return style.display !== 'none' && style.visibility !== 'hidden';
      });
    }

    return children.map(child => ({
      node: child,
      type: child.nodeType === Node.TEXT_NODE ? 'text' : 'element',
      tagName: child.tagName ? child.tagName.toLowerCase() : null,
      id: child.id || null,
      className: child.className || null,
      textContent: child.nodeType === Node.TEXT_NODE ? child.textContent : null,
      children: child.nodeType === Node.ELEMENT_NODE 
        ? this.getElementChildren(child, { ...options, currentDepth: currentDepth + 1 })
        : []
    }));
  }

  static isElementVisible(element) {
    if (!element) return false;
    
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    
    return (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      style.opacity !== '0' &&
      rect.width > 0 &&
      rect.height > 0
    );
  }

  static isElementInViewport(element, threshold = 0) {
    const rect = element.getBoundingClientRect();
    const windowHeight = window.innerHeight || document.documentElement.clientHeight;
    const windowWidth = window.innerWidth || document.documentElement.clientWidth;

    const verticalThreshold = windowHeight * threshold;
    const horizontalThreshold = windowWidth * threshold;

    return (
      rect.top >= -verticalThreshold &&
      rect.left >= -horizontalThreshold &&
      rect.bottom <= windowHeight + verticalThreshold &&
      rect.right <= windowWidth + horizontalThreshold
    );
  }

  static getElementStyles(element, properties = null) {
    const computed = window.getComputedStyle(element);
    
    if (properties) {
      const styles = {};
      properties.forEach(prop => {
        styles[prop] = computed.getPropertyValue(prop);
      });
      return styles;
    }

    const importantStyles = [
      'display', 'position', 'top', 'left', 'right', 'bottom',
      'width', 'height', 'margin', 'padding', 'border',
      'background-color', 'color', 'font-size', 'font-family',
      'z-index', 'opacity', 'visibility', 'overflow'
    ];

    const styles = {};
    importantStyles.forEach(prop => {
      styles[prop] = computed.getPropertyValue(prop);
    });

    return styles;
  }

  static getElementBounds(element) {
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    
    return {
      content: {
        width: element.clientWidth,
        height: element.clientHeight
      },
      padding: {
        top: parseFloat(style.paddingTop) || 0,
        right: parseFloat(style.paddingRight) || 0,
        bottom: parseFloat(style.paddingBottom) || 0,
        left: parseFloat(style.paddingLeft) || 0
      },
      border: {
        top: parseFloat(style.borderTopWidth) || 0,
        right: parseFloat(style.borderRightWidth) || 0,
        bottom: parseFloat(style.borderBottomWidth) || 0,
        left: parseFloat(style.borderLeftWidth) || 0
      },
      margin: {
        top: parseFloat(style.marginTop) || 0,
        right: parseFloat(style.marginRight) || 0,
        bottom: parseFloat(style.marginBottom) || 0,
        left: parseFloat(style.marginLeft) || 0
      },
      viewport: {
        top: rect.top,
        left: rect.left,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height
      },
      offset: {
        top: element.offsetTop,
        left: element.offsetLeft,
        width: element.offsetWidth,
        height: element.offsetHeight
      },
      scroll: {
        top: element.scrollTop,
        left: element.scrollLeft,
        width: element.scrollWidth,
        height: element.scrollHeight
      }
    };
  }

  static getElementText(element, options = {}) {
    const {
      includeHidden = false,
      normalizeWhitespace = true,
      maxLength = null
    } = options;

    let text = '';

    if (includeHidden) {
      text = element.textContent || '';
    } else {
      text = element.innerText || '';
    }

    if (normalizeWhitespace) {
      text = text.replace(/\s+/g, ' ').trim();
    }

    if (maxLength && text.length > maxLength) {
      text = text.substring(0, maxLength) + '...';
    }

    return text;
  }

  static getElementAttributes(element, includeStandard = true) {
    const attributes = {};
    const standardAttributes = [
      'id', 'class', 'name', 'type', 'value', 'href', 'src', 'alt', 'title',
      'role', 'tabindex', 'disabled', 'checked', 'selected', 'hidden'
    ];

    Array.from(element.attributes).forEach(attr => {
      if (includeStandard || !standardAttributes.includes(attr.name)) {
        attributes[attr.name] = attr.value;
      }
    });

    return attributes;
  }

  static getDataAttributes(element) {
    const dataAttributes = {};
    
    Array.from(element.attributes).forEach(attr => {
      if (attr.name.startsWith('data-')) {
        const key = attr.name.substring(5).replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
        dataAttributes[key] = attr.value;
      }
    });

    return dataAttributes;
  }

  static getAriaAttributes(element) {
    const ariaAttributes = {};
    
    Array.from(element.attributes).forEach(attr => {
      if (attr.name.startsWith('aria-')) {
        ariaAttributes[attr.name] = attr.value;
      }
    });

    return ariaAttributes;
  }

  static findElementsByText(text, options = {}) {
    const {
      exact = false,
      caseSensitive = false,
      includeHidden = false,
      tagFilter = null
    } = options;

    const elements = [];
    const searchText = caseSensitive ? text : text.toLowerCase();
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_ELEMENT,
      null,
      false
    );

    let node;
    while (node = walker.nextNode()) {
      if (tagFilter && !tagFilter.includes(node.tagName.toLowerCase())) {
        continue;
      }

      if (!includeHidden && !this.isElementVisible(node)) {
        continue;
      }

      const elementText = this.getElementText(node, { includeHidden });
      const compareText = caseSensitive ? elementText : elementText.toLowerCase();

      const matches = exact 
        ? compareText === searchText
        : compareText.includes(searchText);

      if (matches) {
        elements.push(node);
      }
    }

    return elements;
  }

  static findElementsByAttribute(attributeName, attributeValue = null, options = {}) {
    const {
      exact = true,
      caseSensitive = true,
      includeHidden = false
    } = options;

    const elements = [];
    const searchValue = attributeValue && !caseSensitive 
      ? attributeValue.toLowerCase() 
      : attributeValue;

    document.querySelectorAll(`[${attributeName}]`).forEach(element => {
      if (!includeHidden && !this.isElementVisible(element)) {
        return;
      }

      if (attributeValue === null) {
        elements.push(element);
        return;
      }

      const value = element.getAttribute(attributeName);
      const compareValue = !caseSensitive ? value.toLowerCase() : value;

      const matches = exact 
        ? compareValue === searchValue
        : compareValue.includes(searchValue);

      if (matches) {
        elements.push(element);
      }
    });

    return elements;
  }

  static getFormData(form) {
    if (!form || form.tagName.toLowerCase() !== 'form') {
      return null;
    }

    const formData = {
      action: form.action,
      method: form.method || 'GET',
      enctype: form.enctype || 'application/x-www-form-urlencoded',
      fields: []
    };

    const formElements = form.querySelectorAll('input, select, textarea');
    formElements.forEach(element => {
      const field = {
        name: element.name || null,
        type: element.type || element.tagName.toLowerCase(),
        value: this.getFieldValue(element),
        required: element.required || false,
        disabled: element.disabled || false
      };

      if (element.tagName.toLowerCase() === 'select') {
        field.options = Array.from(element.options).map(option => ({
          value: option.value,
          text: option.textContent,
          selected: option.selected
        }));
      }

      formData.fields.push(field);
    });

    return formData;
  }

  static getFieldValue(element) {
    const tagName = element.tagName.toLowerCase();
    const type = element.type ? element.type.toLowerCase() : '';

    switch (tagName) {
      case 'input':
        if (type === 'checkbox' || type === 'radio') {
          return element.checked ? element.value : null;
        }
        return element.value;
      
      case 'select':
        if (element.multiple) {
          return Array.from(element.selectedOptions).map(option => option.value);
        }
        return element.value;
      
      case 'textarea':
        return element.value;
      
      default:
        return element.value || null;
    }
  }

  static getAllLinks(options = {}) {
    const {
      includeInternalOnly = false,
      includeExternalOnly = false,
      includeHidden = false
    } = options;

    const links = [];
    document.querySelectorAll('a[href]').forEach(link => {
      if (!includeHidden && !this.isElementVisible(link)) {
        return;
      }

      const href = link.href;
      const isExternal = this.isExternalLink(href);

      if (includeInternalOnly && isExternal) return;
      if (includeExternalOnly && !isExternal) return;

      links.push({
        element: link,
        href: href,
        text: this.getElementText(link),
        title: link.title || null,
        target: link.target || null,
        isExternal: isExternal
      });
    });

    return links;
  }

  static isExternalLink(href) {
    try {
      const url = new URL(href, window.location.origin);
      return url.hostname !== window.location.hostname;
    } catch {
      return false;
    }
  }

  static getAllImages(options = {}) {
    const { includeHidden = false } = options;
    
    const images = [];
    document.querySelectorAll('img').forEach(img => {
      if (!includeHidden && !this.isElementVisible(img)) {
        return;
      }

      images.push({
        element: img,
        src: img.src,
        alt: img.alt || null,
        title: img.title || null,
        width: img.width,
        height: img.height,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        isLoaded: img.complete && img.naturalWidth > 0
      });
    });

    return images;
  }

  static getElementEvents(element) {
    const events = [];
    const eventTypes = [
      'click', 'dblclick', 'mousedown', 'mouseup', 'mouseover', 'mouseout',
      'keydown', 'keyup', 'keypress', 'focus', 'blur', 'change', 'input',
      'submit', 'load', 'error', 'resize', 'scroll'
    ];

    eventTypes.forEach(eventType => {
      const listener = element[`on${eventType}`];
      if (listener) {
        events.push({
          type: eventType,
          listener: listener.toString()
        });
      }
    });

    return events;
  }

  static cloneElementInfo(element) {
    return {
      tagName: element.tagName.toLowerCase(),
      id: element.id || null,
      className: element.className || null,
      attributes: this.getElementAttributes(element),
      dataAttributes: this.getDataAttributes(element),
      ariaAttributes: this.getAriaAttributes(element),
      text: this.getElementText(element),
      bounds: this.getElementBounds(element),
      styles: this.getElementStyles(element),
      isVisible: this.isElementVisible(element),
      isInViewport: this.isElementInViewport(element),
      path: this.getElementPath(element),
      depth: this.getElementDepth(element),
      childrenCount: element.children.length,
      events: this.getElementEvents(element)
    };
  }

  static compareElements(element1, element2) {
    const info1 = this.cloneElementInfo(element1);
    const info2 = this.cloneElementInfo(element2);

    return {
      sameTag: info1.tagName === info2.tagName,
      sameId: info1.id === info2.id,
      sameClasses: info1.className === info2.className,
      sameText: info1.text === info2.text,
      sameDepth: info1.depth === info2.depth,
      bothVisible: info1.isVisible && info2.isVisible,
      similarity: this.calculateElementSimilarity(info1, info2)
    };
  }

  static calculateElementSimilarity(info1, info2) {
    let score = 0;
    let maxScore = 0;

    maxScore += 10;
    if (info1.tagName === info2.tagName) score += 10;

    maxScore += 15;
    if (info1.id && info2.id && info1.id === info2.id) score += 15;

    maxScore += 10;
    if (info1.className && info2.className) {
      const classes1 = info1.className.split(' ').sort();
      const classes2 = info2.className.split(' ').sort();
      const commonClasses = classes1.filter(cls => classes2.includes(cls));
      score += (commonClasses.length / Math.max(classes1.length, classes2.length)) * 10;
    }

    maxScore += 5;
    if (info1.text && info2.text && info1.text === info2.text) score += 5;

    return maxScore > 0 ? (score / maxScore) * 100 : 0;
  }

  static createElementSnapshot() {
    return {
      timestamp: Date.now(),
      url: window.location.href,
      title: document.title,
      elementCount: document.querySelectorAll('*').length,
      visibleElementCount: Array.from(document.querySelectorAll('*'))
        .filter(el => this.isElementVisible(el)).length,
      forms: document.querySelectorAll('form').length,
      links: document.querySelectorAll('a[href]').length,
      images: document.querySelectorAll('img').length,
      scripts: document.querySelectorAll('script').length,
      styles: document.querySelectorAll('style, link[rel="stylesheet"]').length
    };
  }
}

window.ElementUtils = ElementUtils;