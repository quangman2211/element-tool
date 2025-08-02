class SelectorGeneratorUtils {
  static generateCSSSelector(element, options = {}) {
    const {
      includeNthChild = false,
      preferUniqueAttributes = true,
      maxLength = 200,
      stopAtUniqueId = true
    } = options;

    if (stopAtUniqueId && element.id && this.isValidIdentifier(element.id)) {
      const idSelector = `#${element.id}`;
      if (this.isUniqueSelector(idSelector)) {
        return idSelector;
      }
    }

    const path = [];
    let current = element;

    while (current && current.nodeType === Node.ELEMENT_NODE && current !== document.documentElement) {
      let selector = current.tagName.toLowerCase();
      
      if (current.id && this.isValidIdentifier(current.id) && stopAtUniqueId) {
        selector += `#${current.id}`;
        path.unshift(selector);
        break;
      }

      if (preferUniqueAttributes) {
        const uniqueAttr = this.findUniqueAttribute(current);
        if (uniqueAttr) {
          selector += uniqueAttr;
          path.unshift(selector);
          if (this.isUniqueSelector(path.join(' > '))) {
            break;
          }
        }
      }

      if (current.className) {
        const classes = this.getStableClasses(current);
        if (classes.length > 0) {
          selector += `.${classes.slice(0, 3).join('.')}`;
        }
      }

      if (includeNthChild || !this.isUniqueSelector(path.concat(selector).join(' > '))) {
        const nthChild = this.getNthChildSelector(current);
        if (nthChild) {
          selector += nthChild;
        }
      }

      path.unshift(selector);
      
      const currentPath = path.join(' > ');
      if (this.isUniqueSelector(currentPath) || currentPath.length > maxLength) {
        break;
      }

      current = current.parentElement;
    }

    return path.join(' > ');
  }

  static generateXPathSelector(element, options = {}) {
    const { useAbsolutePath = false, useTextContent = false } = options;

    if (!useAbsolutePath && element.id && this.isValidIdentifier(element.id)) {
      return `//*[@id="${element.id}"]`;
    }

    const path = [];
    let current = element;

    while (current && current.nodeType === Node.ELEMENT_NODE) {
      const tagName = current.tagName.toLowerCase();
      
      if (current.id && this.isValidIdentifier(current.id) && !useAbsolutePath) {
        path.unshift(`//*[@id="${current.id}"]`);
        break;
      }

      let index = 1;
      let sibling = current.previousElementSibling;
      
      while (sibling) {
        if (sibling.tagName === current.tagName) {
          index++;
        }
        sibling = sibling.previousElementSibling;
      }

      let selector = tagName;
      
      if (useTextContent && current.textContent && current.textContent.trim()) {
        const text = current.textContent.trim().substring(0, 30);
        selector += `[contains(text(),"${text}")]`;
      } else {
        const totalSiblings = current.parentElement 
          ? Array.from(current.parentElement.children)
            .filter(child => child.tagName === current.tagName).length
          : 1;
        
        if (totalSiblings > 1) {
          selector += `[${index}]`;
        }
      }

      path.unshift(selector);
      current = current.parentElement;
    }

    return `/${path.join('/')}`;
  }

  static generateDataTestSelector(element) {
    const testAttributes = [
      'data-testid',
      'data-test',
      'data-cy',
      'data-test-id',
      'data-automation-id',
      'data-qa'
    ];

    for (const attr of testAttributes) {
      const value = element.getAttribute(attr);
      if (value) {
        return `[${attr}="${value}"]`;
      }
    }

    let current = element.parentElement;
    while (current) {
      for (const attr of testAttributes) {
        const value = current.getAttribute(attr);
        if (value) {
          const childSelector = this.generateCSSSelector(element, { stopAtUniqueId: false });
          const parentSelector = `[${attr}="${value}"]`;
          const relativePath = this.getRelativePath(current, element);
          return `${parentSelector} ${relativePath}`;
        }
      }
      current = current.parentElement;
    }

    return null;
  }

  static findUniqueAttribute(element) {
    const attributes = Array.from(element.attributes);
    const priorityAttributes = ['name', 'type', 'role', 'aria-label'];
    
    for (const attrName of priorityAttributes) {
      const attr = attributes.find(a => a.name === attrName);
      if (attr && attr.value) {
        const selector = `[${attr.name}="${attr.value}"]`;
        if (this.isUniqueSelector(`${element.tagName.toLowerCase()}${selector}`)) {
          return selector;
        }
      }
    }

    for (const attr of attributes) {
      if (attr.name.startsWith('data-') && attr.value) {
        const selector = `[${attr.name}="${attr.value}"]`;
        if (this.isUniqueSelector(`${element.tagName.toLowerCase()}${selector}`)) {
          return selector;
        }
      }
    }

    return null;
  }

  static getStableClasses(element) {
    if (!element.className) return [];

    const classes = Array.from(element.classList);
    const unstablePatterns = [
      /^ng-/,
      /^v-/,
      /^css-/,
      /^\w+_\w+__\w+$/,
      /^[a-zA-Z0-9]{6,}$/,
      /-\d{6,}$/,
      /^_/
    ];

    return classes.filter(className => {
      if (!this.isValidIdentifier(className)) return false;
      
      return !unstablePatterns.some(pattern => pattern.test(className));
    });
  }

  static getNthChildSelector(element) {
    const parent = element.parentElement;
    if (!parent) return null;

    const siblings = Array.from(parent.children);
    const sameTagSiblings = siblings.filter(child => child.tagName === element.tagName);
    
    if (sameTagSiblings.length === 1) return null;

    const index = sameTagSiblings.indexOf(element);
    if (index === 0) {
      return ':first-child';
    } else if (index === sameTagSiblings.length - 1) {
      return ':last-child';
    } else {
      return `:nth-child(${siblings.indexOf(element) + 1})`;
    }
  }

  static getRelativePath(ancestor, descendant) {
    const path = [];
    let current = descendant;

    while (current && current !== ancestor && current.parentElement) {
      const tagName = current.tagName.toLowerCase();
      const siblings = Array.from(current.parentElement.children);
      const index = siblings.indexOf(current) + 1;
      
      path.unshift(`${tagName}:nth-child(${index})`);
      current = current.parentElement;
    }

    return path.join(' > ');
  }

  static isValidIdentifier(value) {
    return /^[a-zA-Z][\w-]*$/.test(value);
  }

  static isUniqueSelector(selector) {
    try {
      const elements = document.querySelectorAll(selector);
      return elements.length === 1;
    } catch (error) {
      return false;
    }
  }

  static optimizeSelector(selector) {
    const parts = selector.split(' > ');
    let optimized = parts;

    for (let i = 0; i < optimized.length - 1; i++) {
      const testSelector = [...optimized.slice(0, i), ...optimized.slice(i + 1)].join(' > ');
      if (this.isUniqueSelector(testSelector)) {
        optimized = [...optimized.slice(0, i), ...optimized.slice(i + 1)];
        i--;
      }
    }

    return optimized.join(' > ');
  }

  static escapeSelector(value) {
    return value.replace(/[\s!"#$%&'()*+,.\/:;<=>?@[\\\]^`{|}~]/g, '\\$&');
  }

  static validateXPath(xpath) {
    try {
      const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
      return { valid: true, node: result.singleNodeValue };
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }

  static validateCSSSelector(selector) {
    try {
      const elements = document.querySelectorAll(selector);
      return { valid: true, count: elements.length, elements: Array.from(elements) };
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }

  static compareSelectors(selectors, targetElement) {
    const results = [];

    selectors.forEach(selector => {
      const validation = this.validateCSSSelector(selector);
      
      if (validation.valid) {
        const isUnique = validation.count === 1;
        const matchesTarget = validation.elements.includes(targetElement);
        const length = selector.length;
        const complexity = (selector.match(/[>+~\[\]:]/g) || []).length;

        results.push({
          selector,
          isUnique,
          matchesTarget,
          elementCount: validation.count,
          length,
          complexity,
          score: this.calculateSelectorScore(isUnique, matchesTarget, length, complexity)
        });
      }
    });

    return results.sort((a, b) => b.score - a.score);
  }

  static calculateSelectorScore(isUnique, matchesTarget, length, complexity) {
    let score = 0;
    
    if (matchesTarget) score += 50;
    if (isUnique) score += 30;
    
    score -= length * 0.1;
    score -= complexity * 2;
    
    return Math.max(0, score);
  }

  static generateMultipleSelectorStrategies(element) {
    return {
      shortest: this.generateCSSSelector(element, { includeNthChild: false }),
      stable: this.generateCSSSelector(element, { preferUniqueAttributes: true }),
      withNthChild: this.generateCSSSelector(element, { includeNthChild: true }),
      xpath: this.generateXPathSelector(element),
      xpathWithText: this.generateXPathSelector(element, { useTextContent: true }),
      dataTest: this.generateDataTestSelector(element),
      optimized: null
    };
  }

  static getSelectorRecommendations(element) {
    const strategies = this.generateMultipleSelectorStrategies(element);
    const validSelectors = Object.entries(strategies)
      .filter(([, selector]) => selector)
      .map(([type, selector]) => ({ type, selector }));

    const comparisons = this.compareSelectors(
      validSelectors.map(s => s.selector),
      element
    );

    return comparisons.map(comparison => {
      const strategy = validSelectors.find(s => s.selector === comparison.selector);
      return {
        ...comparison,
        type: strategy ? strategy.type : 'unknown',
        recommendation: this.getSelectorRecommendation(comparison)
      };
    });
  }

  static getSelectorRecommendation(comparison) {
    if (!comparison.matchesTarget) return 'Does not match target element';
    if (comparison.isUnique && comparison.score > 40) return 'Excellent - unique and efficient';
    if (comparison.isUnique) return 'Good - unique selector';
    if (comparison.elementCount < 5) return 'Fair - matches few elements';
    return 'Poor - matches many elements';
  }
}

window.SelectorGeneratorUtils = SelectorGeneratorUtils;