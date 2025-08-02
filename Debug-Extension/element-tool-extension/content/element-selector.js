class ElementSelector {
  static generateSelector(element, options = {}) {
    const {
      preferredType = 'auto',
      includeNthChild = false,
      useShortestPath = true,
      avoidClasses = [],
      preferStableAttributes = true
    } = options;

    switch (preferredType) {
      case 'id':
        return this.generateIdSelector(element);
      case 'class':
        return this.generateClassSelector(element, avoidClasses);
      case 'xpath':
        return this.generateXPathSelector(element);
      case 'css':
        return this.generateCSSSelector(element, includeNthChild, useShortestPath);
      case 'data':
        return this.generateDataAttributeSelector(element);
      default:
        return this.generateOptimalSelector(element, options);
    }
  }

  static generateOptimalSelector(element, options = {}) {
    // Extension highlight classes to always avoid
    const extensionClasses = [
      'element-tool-highlight',
      'element-tool-highlight-hover',
      'element-tool-highlight-selected'
    ];
    
    const avoidClasses = [...(options.avoidClasses || []), ...extensionClasses];
    
    const selectors = [
      this.generateIdSelector(element),
      this.generateDataAttributeSelector(element),
      this.generateCSSSelector(element, false, true),
      this.generateClassSelector(element, avoidClasses),
      this.generateCSSSelector(element, true, false)
    ].filter(Boolean);

    for (const selector of selectors) {
      if (this.isUniqueSelector(selector)) {
        return selector;
      }
    }

    return this.generateXPathSelector(element);
  }

  static generateIdSelector(element) {
    if (element.id && /^[a-zA-Z][\w-]*$/.test(element.id)) {
      return `#${element.id}`;
    }
    return null;
  }

  static generateClassSelector(element, avoidClasses = []) {
    if (!element.className) return null;

    // Extension highlight classes to always avoid
    const extensionClasses = [
      'element-tool-highlight',
      'element-tool-highlight-hover',
      'element-tool-highlight-selected'
    ];
    
    const allAvoidClasses = [...avoidClasses, ...extensionClasses];

    const classes = Array.from(element.classList)
      .filter(cls => !allAvoidClasses.includes(cls))
      .filter(cls => /^[a-zA-Z][\w-]*$/.test(cls));

    if (classes.length === 0) return null;

    const tagName = element.tagName.toLowerCase();
    
    for (let i = 1; i <= classes.length; i++) {
      const combinations = this.getCombinations(classes, i);
      for (const combination of combinations) {
        const selector = `${tagName}.${combination.join('.')}`;
        if (this.isUniqueSelector(selector)) {
          return selector;
        }
      }
    }

    return `${tagName}.${classes.join('.')}`;
  }

  static generateCSSSelector(element, includeNthChild = false, useShortestPath = true) {
    const path = [];
    let current = element;

    while (current && current.nodeType === Node.ELEMENT_NODE) {
      let selector = current.tagName.toLowerCase();
      
      if (current.id && /^[a-zA-Z][\w-]*$/.test(current.id)) {
        selector += `#${current.id}`;
        path.unshift(selector);
        break;
      }

      if (current.className) {
        // Extension highlight classes to avoid
        const extensionClasses = [
          'element-tool-highlight',
          'element-tool-highlight-hover',
          'element-tool-highlight-selected'
        ];
        
        const validClasses = Array.from(current.classList)
          .filter(cls => !extensionClasses.includes(cls))
          .filter(cls => /^[a-zA-Z][\w-]*$/.test(cls));
        if (validClasses.length > 0) {
          selector += `.${validClasses.slice(0, 2).join('.')}`;
        }
      }

      const attributeSelectors = this.generateAttributeSelectors(current);
      if (attributeSelectors) {
        selector += attributeSelectors;
      }

      if (includeNthChild) {
        const nthChild = this.getNthChildSelector(current);
        if (nthChild) {
          selector += nthChild;
        }
      }

      path.unshift(selector);
      
      if (useShortestPath && this.isUniqueSelector(path.join(' > '))) {
        break;
      }

      current = current.parentElement;
    }

    return path.join(' > ');
  }

  static generateAttributeSelectors(element) {
    const stableAttributes = ['name', 'type', 'role', 'data-testid', 'data-cy'];
    const selectors = [];

    for (const attr of stableAttributes) {
      const value = element.getAttribute(attr);
      if (value && /^[\w-]+$/.test(value)) {
        selectors.push(`[${attr}="${value}"]`);
      }
    }

    return selectors.slice(0, 2).join('');
  }

  static generateDataAttributeSelector(element) {
    const dataAttributes = Array.from(element.attributes)
      .filter(attr => attr.name.startsWith('data-'))
      .filter(attr => /^[\w-]+$/.test(attr.value));

    for (const attr of dataAttributes) {
      const selector = `[${attr.name}="${attr.value}"]`;
      if (this.isUniqueSelector(selector)) {
        return selector;
      }
    }

    return null;
  }

  static generateXPathSelector(element) {
    const path = [];
    let current = element;

    while (current && current.nodeType === Node.ELEMENT_NODE) {
      const tagName = current.tagName.toLowerCase();
      
      if (current.id) {
        path.unshift(`//${tagName}[@id="${current.id}"]`);
        break;
      }

      const index = this.getElementIndex(current);
      path.unshift(`${tagName}[${index}]`);
      current = current.parentElement;
    }

    return path.length > 0 ? `/${path.join('/')}` : null;
  }

  static getElementIndex(element) {
    let index = 1;
    let sibling = element.previousElementSibling;
    
    while (sibling) {
      if (sibling.tagName === element.tagName) {
        index++;
      }
      sibling = sibling.previousElementSibling;
    }
    
    return index;
  }

  static getNthChildSelector(element) {
    const parent = element.parentElement;
    if (!parent) return null;

    const siblings = Array.from(parent.children);
    const index = siblings.indexOf(element) + 1;
    
    if (siblings.length === 1) return null;
    
    return `:nth-child(${index})`;
  }

  static isUniqueSelector(selector) {
    try {
      const elements = document.querySelectorAll(selector);
      return elements.length === 1;
    } catch (e) {
      return false;
    }
  }

  static getCombinations(array, length) {
    if (length === 1) return array.map(item => [item]);
    
    const combinations = [];
    for (let i = 0; i < array.length - length + 1; i++) {
      const head = array[i];
      const tail = this.getCombinations(array.slice(i + 1), length - 1);
      tail.forEach(combination => combinations.push([head, ...combination]));
    }
    
    return combinations;
  }

  static validateSelector(selector, type = 'css') {
    try {
      if (type === 'css') {
        document.querySelector(selector);
        return { valid: true, elements: document.querySelectorAll(selector).length };
      } else if (type === 'xpath') {
        const result = document.evaluate(selector, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
        return { valid: true, elements: result.snapshotLength };
      }
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }

  static getSelectorVariations(element) {
    // Extension highlight classes to avoid
    const extensionClasses = [
      'element-tool-highlight',
      'element-tool-highlight-hover',
      'element-tool-highlight-selected'
    ];
    
    // Basic variations
    const basicSelectors = {
      optimal: this.generateOptimalSelector(element),
      id: this.generateIdSelector(element),
      class: this.generateClassSelector(element, extensionClasses),
      css: this.generateCSSSelector(element),
      cssWithNth: this.generateCSSSelector(element, true),
      xpath: this.generateXPathSelector(element),
      dataAttribute: this.generateDataAttributeSelector(element)
    };

    // Enhanced variations using SelectorGeneratorUtils if available
    if (window.SelectorGeneratorUtils) {
      const advanced = window.SelectorGeneratorUtils.generateMultipleSelectorStrategies(element);
      return {
        ...basicSelectors,
        shortest: advanced.shortest,
        stable: advanced.stable,
        withPosition: advanced.withNthChild,
        xpathSimple: advanced.xpath,
        xpathWithText: advanced.xpathWithText,
        testSelector: advanced.dataTest
      };
    }

    return basicSelectors;
  }

  static getElementBySelector(selector, type = 'css') {
    try {
      if (type === 'css') {
        return document.querySelector(selector);
      } else if (type === 'xpath') {
        const result = document.evaluate(selector, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
        return result.singleNodeValue;
      }
    } catch (error) {
      console.error('Error finding element:', error);
      return null;
    }
  }

  static getAllElementsBySelector(selector, type = 'css') {
    try {
      if (type === 'css') {
        return Array.from(document.querySelectorAll(selector));
      } else if (type === 'xpath') {
        const result = document.evaluate(selector, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
        const elements = [];
        for (let i = 0; i < result.snapshotLength; i++) {
          elements.push(result.snapshotItem(i));
        }
        return elements;
      }
    } catch (error) {
      console.error('Error finding elements:', error);
      return [];
    }
  }
}

window.ElementSelector = ElementSelector;