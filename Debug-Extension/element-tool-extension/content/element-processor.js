class ElementProcessor {
  constructor() {
    this.highlightedElements = new Set();
    this.highlightStyle = null;
    this.init();
  }

  init() {
    this.createHighlightStyles();
  }

  createHighlightStyles() {
    if (this.highlightStyle) return;

    this.highlightStyle = document.createElement('style');
    this.highlightStyle.id = 'element-tool-highlight-styles';
    this.highlightStyle.textContent = `
      .element-tool-highlight {
        outline: 2px solid #ff6b6b !important;
        outline-offset: -2px !important;
        background-color: rgba(255, 107, 107, 0.1) !important;
        position: relative !important;
        z-index: 999999 !important;
      }
      
      .element-tool-highlight-hover {
        outline: 2px solid #4ecdc4 !important;
        outline-offset: -2px !important;
        background-color: rgba(78, 205, 196, 0.1) !important;
        position: relative !important;
        z-index: 999999 !important;
      }
      
      .element-tool-highlight-selected {
        outline: 3px solid #45b7d1 !important;
        outline-offset: -3px !important;
        background-color: rgba(69, 183, 209, 0.15) !important;
        position: relative !important;
        z-index: 999999 !important;
      }
      
      .element-tool-tooltip {
        position: absolute !important;
        background: #2c3e50 !important;
        color: white !important;
        padding: 8px 12px !important;
        border-radius: 4px !important;
        font-family: Arial, sans-serif !important;
        font-size: 12px !important;
        z-index: 1000000 !important;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3) !important;
        max-width: 300px !important;
        word-wrap: break-word !important;
        pointer-events: none !important;
      }
    `;
    
    document.head.appendChild(this.highlightStyle);
  }

  highlightElement(element, type = 'default') {
    if (!element || !element.nodeType === Node.ELEMENT_NODE) return;

    this.removeHighlight(element);
    
    const className = this.getHighlightClass(type);
    element.classList.add(className);
    this.highlightedElements.add({element, className});
    
    if (type === 'hover') {
      this.showTooltip(element);
    }
  }

  removeHighlight(element) {
    if (!element) return;

    const highlightClasses = [
      'element-tool-highlight',
      'element-tool-highlight-hover', 
      'element-tool-highlight-selected'
    ];
    
    highlightClasses.forEach(cls => element.classList.remove(cls));
    
    this.highlightedElements.forEach(item => {
      if (item.element === element) {
        this.highlightedElements.delete(item);
      }
    });
    
    this.hideTooltip();
  }

  removeAllHighlights() {
    this.highlightedElements.forEach(item => {
      item.element.classList.remove(item.className);
    });
    this.highlightedElements.clear();
    this.hideTooltip();
  }

  getHighlightClass(type) {
    switch (type) {
      case 'hover':
        return 'element-tool-highlight-hover';
      case 'selected':
        return 'element-tool-highlight-selected';
      default:
        return 'element-tool-highlight';
    }
  }

  showTooltip(element) {
    this.hideTooltip();
    
    const tooltip = document.createElement('div');
    tooltip.className = 'element-tool-tooltip';
    tooltip.id = 'element-tool-tooltip';
    
    const info = this.getElementTooltipInfo(element);
    tooltip.innerHTML = info;
    
    document.body.appendChild(tooltip);
    this.positionTooltip(tooltip, element);
  }

  hideTooltip() {
    const tooltip = document.getElementById('element-tool-tooltip');
    if (tooltip) {
      tooltip.remove();
    }
  }

  getElementTooltipInfo(element) {
    const tag = element.tagName.toLowerCase();
    const id = element.id ? `#${element.id}` : '';
    const classes = element.className ? `.${Array.from(element.classList).join('.')}` : '';
    const text = element.textContent?.trim().substring(0, 50) || '';
    const selector = window.ElementSelector ? window.ElementSelector.generateOptimalSelector(element) : '';
    
    return `
      <div><strong>${tag}${id}${classes}</strong></div>
      ${text ? `<div>Text: ${text}${text.length > 50 ? '...' : ''}</div>` : ''}
      ${selector ? `<div>Selector: ${selector}</div>` : ''}
    `;
  }

  positionTooltip(tooltip, element) {
    const rect = element.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    
    let top = rect.top - tooltipRect.height - 10;
    let left = rect.left;
    
    if (top < 0) {
      top = rect.bottom + 10;
    }
    
    if (left + tooltipRect.width > window.innerWidth) {
      left = window.innerWidth - tooltipRect.width - 10;
    }
    
    if (left < 0) {
      left = 10;
    }
    
    tooltip.style.top = (top + window.scrollY) + 'px';
    tooltip.style.left = (left + window.scrollX) + 'px';
  }

  extractElementData(element, options = {}) {
    const {
      includeText = true,
      includeAttributes = true,
      includeStyles = false,
      includePosition = false,
      includeChildren = false
    } = options;

    const data = {
      tagName: element.tagName.toLowerCase(),
      selector: window.ElementSelector ? window.ElementSelector.generateOptimalSelector(element) : null
    };

    if (includeText) {
      data.text = {
        content: element.textContent?.trim() || '',
        innerText: element.innerText?.trim() || '',
        value: element.value || null
      };
    }

    if (includeAttributes) {
      data.attributes = {};
      Array.from(element.attributes).forEach(attr => {
        data.attributes[attr.name] = attr.value;
      });
    }

    if (includeStyles) {
      const computed = window.getComputedStyle(element);
      data.styles = {
        display: computed.display,
        visibility: computed.visibility,
        opacity: computed.opacity,
        position: computed.position,
        zIndex: computed.zIndex,
        color: computed.color,
        backgroundColor: computed.backgroundColor,
        fontSize: computed.fontSize,
        fontFamily: computed.fontFamily
      };
    }

    if (includePosition) {
      const rect = element.getBoundingClientRect();
      data.position = {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        top: rect.top,
        left: rect.left,
        right: rect.right,
        bottom: rect.bottom
      };
    }

    if (includeChildren) {
      data.children = Array.from(element.children).map(child => ({
        tagName: child.tagName.toLowerCase(),
        id: child.id || null,
        className: child.className || null
      }));
    }

    return data;
  }

  bulkExtractData(selectors, options = {}) {
    const results = [];
    
    selectors.forEach(selector => {
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach(element => {
          results.push({
            selector: selector,
            data: this.extractElementData(element, options)
          });
        });
      } catch (error) {
        results.push({
          selector: selector,
          error: error.message
        });
      }
    });
    
    return results;
  }

  modifyElements(selector, modifications = {}) {
    const {
      text,
      attributes,
      styles,
      addClass,
      removeClass,
      hide,
      show
    } = modifications;

    const elements = document.querySelectorAll(selector);
    const results = [];

    elements.forEach(element => {
      const result = { element: element, changes: [] };

      try {
        if (text !== undefined) {
          element.textContent = text;
          result.changes.push('text modified');
        }

        if (attributes) {
          Object.entries(attributes).forEach(([name, value]) => {
            if (value === null) {
              element.removeAttribute(name);
              result.changes.push(`removed attribute: ${name}`);
            } else {
              element.setAttribute(name, value);
              result.changes.push(`set attribute: ${name}`);
            }
          });
        }

        if (styles) {
          Object.entries(styles).forEach(([property, value]) => {
            element.style[property] = value;
            result.changes.push(`set style: ${property}`);
          });
        }

        if (addClass) {
          const classes = Array.isArray(addClass) ? addClass : [addClass];
          classes.forEach(cls => {
            element.classList.add(cls);
            result.changes.push(`added class: ${cls}`);
          });
        }

        if (removeClass) {
          const classes = Array.isArray(removeClass) ? removeClass : [removeClass];
          classes.forEach(cls => {
            element.classList.remove(cls);
            result.changes.push(`removed class: ${cls}`);
          });
        }

        if (hide) {
          element.style.display = 'none';
          result.changes.push('hidden element');
        }

        if (show) {
          element.style.display = '';
          result.changes.push('shown element');
        }

        result.success = true;
      } catch (error) {
        result.error = error.message;
        result.success = false;
      }

      results.push(result);
    });

    return results;
  }

  scrollToElement(selector, options = {}) {
    const {
      behavior = 'smooth',
      block = 'center',
      inline = 'center'
    } = options;

    const element = document.querySelector(selector);
    if (element) {
      element.scrollIntoView({
        behavior,
        block,
        inline
      });
      
      this.highlightElement(element, 'selected');
      setTimeout(() => this.removeHighlight(element), 3000);
      
      return true;
    }
    
    return false;
  }

  measureElement(selector) {
    const element = document.querySelector(selector);
    if (!element) return null;

    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    
    return {
      boundingRect: {
        width: rect.width,
        height: rect.height,
        top: rect.top,
        left: rect.left,
        right: rect.right,
        bottom: rect.bottom
      },
      offset: {
        width: element.offsetWidth,
        height: element.offsetHeight,
        top: element.offsetTop,
        left: element.offsetLeft
      },
      client: {
        width: element.clientWidth,
        height: element.clientHeight,
        top: element.clientTop,
        left: element.clientLeft
      },
      scroll: {
        width: element.scrollWidth,
        height: element.scrollHeight,
        top: element.scrollTop,
        left: element.scrollLeft
      },
      margin: {
        top: parseFloat(style.marginTop),
        right: parseFloat(style.marginRight),
        bottom: parseFloat(style.marginBottom),
        left: parseFloat(style.marginLeft)
      },
      padding: {
        top: parseFloat(style.paddingTop),
        right: parseFloat(style.paddingRight),
        bottom: parseFloat(style.paddingBottom),
        left: parseFloat(style.paddingLeft)
      },
      border: {
        top: parseFloat(style.borderTopWidth),
        right: parseFloat(style.borderRightWidth),
        bottom: parseFloat(style.borderBottomWidth),
        left: parseFloat(style.borderLeftWidth)
      }
    };
  }

  findSimilarElements(referenceElement, options = {}) {
    const {
      byTag = true,
      byClass = true,
      byAttributes = false,
      exactMatch = false
    } = options;

    const similar = [];
    const refTag = referenceElement.tagName.toLowerCase();
    const refClasses = Array.from(referenceElement.classList);
    const refAttributes = Array.from(referenceElement.attributes);

    document.querySelectorAll('*').forEach(element => {
      if (element === referenceElement) return;

      let score = 0;
      let maxScore = 0;

      if (byTag) {
        maxScore += 1;
        if (element.tagName.toLowerCase() === refTag) {
          score += 1;
        }
      }

      if (byClass && refClasses.length > 0) {
        maxScore += 1;
        const elementClasses = Array.from(element.classList);
        const commonClasses = refClasses.filter(cls => elementClasses.includes(cls));
        
        if (exactMatch) {
          if (commonClasses.length === refClasses.length && elementClasses.length === refClasses.length) {
            score += 1;
          }
        } else {
          score += commonClasses.length / refClasses.length;
        }
      }

      if (byAttributes && refAttributes.length > 0) {
        maxScore += 1;
        const elementAttributes = Array.from(element.attributes);
        const commonAttrs = refAttributes.filter(attr => 
          element.getAttribute(attr.name) === attr.value
        );
        
        score += commonAttrs.length / refAttributes.length;
      }

      const similarity = maxScore > 0 ? score / maxScore : 0;
      
      if (similarity > 0.5) {
        similar.push({
          element,
          similarity,
          selector: window.ElementSelector ? window.ElementSelector.generateOptimalSelector(element) : null
        });
      }
    });

    return similar.sort((a, b) => b.similarity - a.similarity);
  }

  cleanup() {
    this.removeAllHighlights();
    
    if (this.highlightStyle) {
      this.highlightStyle.remove();
      this.highlightStyle = null;
    }
    
    this.hideTooltip();
  }
}

if (!window.ElementProcessor) {
  window.ElementProcessor = new ElementProcessor();
}