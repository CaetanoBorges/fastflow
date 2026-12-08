/**
 * SISTEMA COMPLETO DE COLETA DE DADOS NO FRONTEND
 * Versão: 2.0.0
 * Inclui: tracking de cliques, menus, tempo na tela, botões, erros, performance,
 * query parameters e hash da URL
 */

// ============================
// CLASSE PRINCIPAL
// ============================

class FrontendDataCollector {
    constructor(options = {}) {
        // Configurações padrão
        this.config = {
            autoStart: true,
            localStorageKey: 'userSessionData',
            trackAreas: true,
            trackClicks: true,
            trackMenus: true,
            trackErrors: true,
            trackPerformance: true,
            trackUrlChanges: true,
            trackQueryParams: true,
            trackHashChanges: true,
            sessionTimeout: 30 * 60 * 1000, // 30 minutos
            debugMode: false,
            captureAllQueryParams: true,
            excludedQueryParams: ['password', 'token', 'secret', 'key', 'auth'],
            excludedHashParams: ['access_token', 'token'],
            ...options
        };

        // Dados da sessão
        this.sessionData = {
            sessionId: this.generateSessionId(),
            startTime: new Date().toISOString(),
            endTime: null,
            pageViews: [],
            clicks: [],
            menuInteractions: [],
            buttonInteractions: [],
            timeOnScreen: {},
            formInteractions: [],
            scrollEvents: [],
            errors: [],
            performance: {},
            urlHistory: [],
            queryParamsHistory: [],
            hashHistory: [],
            userInfo: {
                userAgent: navigator.userAgent,
                screenResolution: `${window.screen.width}x${window.screen.height}`,
                colorDepth: window.screen.colorDepth,
                language: navigator.language,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                platform: navigator.platform,
                cookiesEnabled: navigator.cookieEnabled
            },
            deviceInfo: this.getDeviceInfo(),
            currentPage: this.getCurrentUrl(),
            currentQuery: this.getQueryParams(),
            currentHash: this.getHashParams(),
            referrer: document.referrer || 'direct'
        };

        // Estado do sistema
        this.currentScreen = null;
        this.screenStartTime = null;
        this.currentArea = null;
        this.areaStartTime = null;
        this.sessionTimer = null;
        this.scrollDepth = 0;
        this.isInitialized = false;
        this.lastActivity = Date.now();
        this.previousUrl = null;
        this.previousQuery = null;
        this.previousHash = null;

        // Inicialização automática se configurado
        if (this.config.autoStart) {
            this.initialize();
        }
    }

    // ============================
    // MÉTODOS DE INICIALIZAÇÃO
    // ============================

    initialize() {
        if (this.isInitialized) {
            this.debug('Sistema já inicializado');
            return;
        }

        try {
            this.debug('Inicializando sistema de coleta de dados...');
            
            // Registrar URL inicial
            this.previousUrl = this.getCurrentUrl();
            this.previousQuery = this.getQueryParams();
            this.previousHash = this.getHashParams();
            
            // Carregar dados existentes
            this.loadFromLocalStorage();
            
            // Registrar visualização da página atual com query e hash
            this.trackPageView();
            
            // Configurar todos os trackings
            if (this.config.trackClicks) this.setupClickTracking();
            if (this.config.trackMenus) this.setupMenuTracking();
            if (this.config.trackAreas) this.setupAreaTracking();
            if (this.config.trackErrors) this.setupErrorTracking();
            if (this.config.trackPerformance) this.setupPerformanceTracking();
            if (this.config.trackUrlChanges) this.setupUrlChangeTracking();
            
            // Configurações adicionais
            this.setupScrollTracking();
            this.setupFormTracking();
            this.setupActivityTracking();
            this.setupSessionTimer();
            this.setupUnloadHandler();
            
            this.isInitialized = true;
            this.debug('Sistema inicializado com sucesso');
            
        } catch (error) {
            console.error('Erro ao inicializar sistema de coleta:', error);
            this.trackError({
                type: 'system_initialization',
                message: error.message,
                stack: error.stack
            });
        }
    }

    // ============================
    // MANIPULAÇÃO DE URL, QUERY E HASH
    // ============================

    getCurrentUrl() {
        return window.location.href;
    }

    getUrlWithoutParams() {
        return window.location.origin + window.location.pathname;
    }

    getQueryParams() {
        try {
            const search = window.location.search;
            if (!search) return {};
            
            const params = new URLSearchParams(search);
            const queryObj = {};
            
            for (const [key, value] of params.entries()) {
                // Verificar se é parâmetro sensível
                if (this.isSensitiveParam(key)) {
                    queryObj[key] = '[PROTECTED]';
                } else {
                    queryObj[key] = value;
                }
            }
            
            return queryObj;
        } catch (error) {
            this.debug(`Erro ao obter query params: ${error.message}`);
            return {};
        }
    }

    getHashParams() {
        try {
            const hash = window.location.hash;
            if (!hash || hash === '#') return {};
            
            // Remover o # inicial
            const hashContent = hash.substring(1);
            
            // Se o hash contém parâmetros (ex: #access_token=abc&state=xyz)
            if (hashContent.includes('=')) {
                const params = new URLSearchParams(hashContent);
                const hashObj = {};
                
                for (const [key, value] of params.entries()) {
                    if (this.isSensitiveHashParam(key)) {
                        hashObj[key] = '[PROTECTED]';
                    } else {
                        hashObj[key] = value;
                    }
                }
                
                return hashObj;
            } else {
                // Hash simples (ex: #section1)
                return { fragment: hashContent };
            }
        } catch (error) {
            this.debug(`Erro ao obter hash params: ${error.message}`);
            return {};
        }
    }

    isSensitiveParam(paramName) {
        if (!this.config.captureAllQueryParams) return true;
        
        const lowerParam = paramName.toLowerCase();
        return this.config.excludedQueryParams.some(excluded => 
            lowerParam.includes(excluded.toLowerCase())
        );
    }

    isSensitiveHashParam(paramName) {
        const lowerParam = paramName.toLowerCase();
        return this.config.excludedHashParams.some(excluded => 
            lowerParam.includes(excluded.toLowerCase())
        );
    }

    getQueryString() {
        const params = this.getQueryParams();
        return Object.keys(params)
            .map(key => `${key}=${params[key]}`)
            .join('&');
    }

    getHashString() {
        const params = this.getHashParams();
        if (Object.keys(params).length === 0) return '';
        
        if (params.fragment) {
            return `#${params.fragment}`;
        }
        
        return '#' + Object.keys(params)
            .map(key => `${key}=${params[key]}`)
            .join('&');
    }

    // ============================
    // TRACKING DE MUDANÇAS NA URL
    // ============================

    setupUrlChangeTracking() {
        // Monitorar mudanças no hash
        window.addEventListener('hashchange', () => {
            this.trackUrlChange('hash');
        });

        // Monitorar mudanças no estado (para SPA)
        this.setupHistoryTracking();

        // Monitorar mudanças em query parameters (se possível)
        this.setupQueryParamTracking();

        // Verificar periodicamente por mudanças
        this.setupUrlPolling();
    }

    setupHistoryTracking() {
        // Sobrescrever pushState e replaceState para capturar mudanças em SPAs
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;

        history.pushState = function(state, title, url) {
            const result = originalPushState.apply(this, arguments);
            if (window.dataCollector) {
                window.dataCollector.trackUrlChange('pushState', url);
            }
            return result;
        };

        history.replaceState = function(state, title, url) {
            const result = originalReplaceState.apply(this, arguments);
            if (window.dataCollector) {
                window.dataCollector.trackUrlChange('replaceState', url);
            }
            return result;
        };

        // Capturar popstate (navegação com botões voltar/avançar)
        window.addEventListener('popstate', () => {
            this.trackUrlChange('popstate');
        });
    }

    setupQueryParamTracking() {
        // Verificar periodicamente se query params mudaram
        this.queryParamCheckInterval = setInterval(() => {
            const currentQuery = this.getQueryParams();
            const currentQueryStr = JSON.stringify(currentQuery);
            const previousQueryStr = JSON.stringify(this.previousQuery);
            
            if (currentQueryStr !== previousQueryStr) {
                this.trackQueryParamChange(this.previousQuery, currentQuery);
                this.previousQuery = currentQuery;
            }
        }, 1000); // Verificar a cada segundo
    }

    setupUrlPolling() {
        // Verificar periodicamente mudanças na URL completa
        this.urlPollingInterval = setInterval(() => {
            const currentUrl = this.getCurrentUrl();
            if (currentUrl !== this.previousUrl) {
                this.trackUrlChange('polling');
                this.previousUrl = currentUrl;
            }
        }, 2000); // Verificar a cada 2 segundos
    }

    trackUrlChange(source, newUrl = null) {
        const previousUrl = this.previousUrl;
        const currentUrl = newUrl || this.getCurrentUrl();
        
        if (previousUrl === currentUrl) return;
        
        this.updateActivity();
        
        const urlData = {
            timestamp: new Date().toISOString(),
            source: source,
            previousUrl: previousUrl,
            currentUrl: currentUrl,
            previousQuery: this.previousQuery,
            currentQuery: this.getQueryParams(),
            previousHash: this.previousHash,
            currentHash: this.getHashParams(),
            isQueryChange: this.isQueryChange(previousUrl, currentUrl),
            isHashChange: this.isHashChange(previousUrl, currentUrl),
            isPathChange: this.isPathChange(previousUrl, currentUrl),
            referrer: document.referrer,
            trigger: this.getUrlChangeTrigger(source)
        };
        
        this.sessionData.urlHistory.push(urlData);
        this.previousUrl = currentUrl;
        this.previousQuery = this.getQueryParams();
        this.previousHash = this.getHashParams();
        
        this.debug(`Mudança de URL (${source}): ${previousUrl} -> ${currentUrl}`);
        
        // Se for uma mudança significativa (não apenas hash), registrar como page view
        if (urlData.isPathChange || urlData.isQueryChange) {
            this.trackPageView();
        }
        
        // Salvar imediatamente para mudanças de URL
        this.saveToLocalStorage();
        
        return urlData;
    }

    trackQueryParamChange(oldParams, newParams) {
        const changedParams = {};
        const addedParams = {};
        const removedParams = {};
        
        // Encontrar parâmetros modificados
        for (const key in newParams) {
            if (oldParams[key] !== undefined && oldParams[key] !== newParams[key]) {
                changedParams[key] = {
                    old: oldParams[key],
                    new: newParams[key]
                };
            } else if (oldParams[key] === undefined) {
                addedParams[key] = newParams[key];
            }
        }
        
        // Encontrar parâmetros removidos
        for (const key in oldParams) {
            if (newParams[key] === undefined) {
                removedParams[key] = oldParams[key];
            }
        }
        
        const hasChanges = Object.keys(changedParams).length > 0 || 
                          Object.keys(addedParams).length > 0 || 
                          Object.keys(removedParams).length > 0;
        
        if (!hasChanges) return;
        
        const queryData = {
            timestamp: new Date().toISOString(),
            previousQuery: oldParams,
            currentQuery: newParams,
            changedParams: changedParams,
            addedParams: addedParams,
            removedParams: removedParams,
            url: this.getCurrentUrl(),
            source: 'query_change'
        };
        
        this.sessionData.queryParamsHistory.push(queryData);
        
        this.debug(`Query params alterados: ${JSON.stringify(queryData.changedParams)}`);
        
        // Limitar histórico
        if (this.sessionData.queryParamsHistory.length > 100) {
            this.sessionData.queryParamsHistory.shift();
        }
        
        this.saveToLocalStorage();
        
        return queryData;
    }

    trackHashChange(oldHash, newHash) {
        const hashData = {
            timestamp: new Date().toISOString(),
            previousHash: oldHash,
            currentHash: newHash,
            url: this.getCurrentUrl(),
            source: 'hash_change'
        };
        
        this.sessionData.hashHistory.push(hashData);
        
        this.debug(`Hash alterado: ${JSON.stringify(oldHash)} -> ${JSON.stringify(newHash)}`);
        
        // Limitar histórico
        if (this.sessionData.hashHistory.length > 100) {
            this.sessionData.hashHistory.shift();
        }
        
        this.saveToLocalStorage();
        
        return hashData;
    }

    isQueryChange(oldUrl, newUrl) {
        try {
            const oldUrlObj = new URL(oldUrl);
            const newUrlObj = new URL(newUrl);
            
            return oldUrlObj.search !== newUrlObj.search;
        } catch (error) {
            return false;
        }
    }

    isHashChange(oldUrl, newUrl) {
        try {
            const oldUrlObj = new URL(oldUrl);
            const newUrlObj = new URL(newUrl);
            
            return oldUrlObj.hash !== newUrlObj.hash;
        } catch (error) {
            return false;
        }
    }

    isPathChange(oldUrl, newUrl) {
        try {
            const oldUrlObj = new URL(oldUrl);
            const newUrlObj = new URL(newUrl);
            
            return oldUrlObj.pathname !== newUrlObj.pathname;
        } catch (error) {
            return false;
        }
    }

    getUrlChangeTrigger(source) {
        const triggers = {
            'hash': 'hash_change',
            'pushState': 'spa_navigation',
            'replaceState': 'spa_replace',
            'popstate': 'browser_navigation',
            'polling': 'polling_detection',
            'link_click': 'link_click',
            'form_submit': 'form_submit'
        };
        
        return triggers[source] || 'unknown';
    }

    // ============================
    // GERENCIAMENTO DE SESSÃO
    // ============================

    generateSessionId() {
        return 'sess_' + Date.now() + '_' + Math.random().toString(36).substr(2, 12);
    }

    getDeviceInfo() {
        const ua = navigator.userAgent;
        let device = 'desktop';
        let browser = 'unknown';
        
        // Detectar dispositivo
        if (/Android/i.test(ua)) device = 'android';
        else if (/iPhone|iPad|iPod/i.test(ua)) device = 'ios';
        else if (/Windows Phone/i.test(ua)) device = 'windows_phone';
        else if (/Tablet|iPad/i.test(ua)) device = 'tablet';
        else if (/Mobile/i.test(ua)) device = 'mobile';
        
        // Detectar navegador
        if (/Chrome/i.test(ua)) browser = 'chrome';
        else if (/Firefox/i.test(ua)) browser = 'firefox';
        else if (/Safari/i.test(ua)) browser = 'safari';
        else if (/Edge/i.test(ua)) browser = 'edge';
        else if (/Opera|OPR/i.test(ua)) browser = 'opera';
        
        return {
            type: device,
            browser: browser,
            userAgent: ua.substring(0, 200) // Limitar tamanho
        };
    }

    setupSessionTimer() {
        // Renovar sessão a cada atividade
        this.sessionTimer = setInterval(() => {
            const now = Date.now();
            const inactiveTime = now - this.lastActivity;
            
            if (inactiveTime > this.config.sessionTimeout) {
                this.endSession();
                this.startNewSession();
            }
        }, 60000); // Verificar a cada minuto
    }

    updateActivity() {
        this.lastActivity = Date.now();
    }

    startNewSession() {
        this.debug('Iniciando nova sessão');
        
        // Finalizar sessão atual
        this.endSession();
        
        // Criar nova sessão
        this.sessionData = {
            ...this.sessionData,
            sessionId: this.generateSessionId(),
            startTime: new Date().toISOString(),
            endTime: null,
            clicks: [],
            menuInteractions: [],
            buttonInteractions: [],
            timeOnScreen: {},
            formInteractions: [],
            scrollEvents: [],
            errors: [],
            urlHistory: [],
            queryParamsHistory: [],
            hashHistory: [],
            currentPage: this.getCurrentUrl(),
            currentQuery: this.getQueryParams(),
            currentHash: this.getHashParams()
        };
        
        this.trackPageView();
        this.saveToLocalStorage();
    }

    endSession() {
        if (this.sessionData.endTime) return;
        
        this.sessionData.endTime = new Date().toISOString();
        this.trackScreenTime(); // Finalizar tempo da tela atual
        
        // Calcular tempo total da sessão
        const start = new Date(this.sessionData.startTime);
        const end = new Date(this.sessionData.endTime);
        this.sessionData.totalSessionTime = end - start;
        
        this.debug(`Sessão finalizada. Duração: ${this.sessionData.totalSessionTime}ms`);
        this.saveToLocalStorage();
    }

    // ============================
    // TRACKING DE PÁGINA E VIEWS
    // ============================

    trackPageView() {
        const currentUrl = this.getCurrentUrl();
        const queryParams = this.getQueryParams();
        const hashParams = this.getHashParams();
        
        const pageView = {
            timestamp: new Date().toISOString(),
            url: currentUrl,
            urlWithoutParams: this.getUrlWithoutParams(),
            queryParams: queryParams,
            hashParams: hashParams,
            queryString: this.getQueryString(),
            hashString: this.getHashString(),
            title: document.title,
            referrer: this.sessionData.referrer,
            loadTime: null, // Será preenchido pelo performance tracking
            isHashNavigation: Object.keys(hashParams).length > 0,
            hasQueryParams: Object.keys(queryParams).length > 0
        };
        
        this.sessionData.pageViews.push(pageView);
        this.sessionData.currentPage = currentUrl;
        this.sessionData.currentQuery = queryParams;
        this.sessionData.currentHash = hashParams;
        
        this.debug(`Page view registrada: ${document.title}`);
        this.debug(`Query params: ${JSON.stringify(queryParams)}`);
        this.debug(`Hash params: ${JSON.stringify(hashParams)}`);
        
        this.saveToLocalStorage();
        
        return pageView;
    }

    // ============================
    // TRACKING DE CLIQUES
    // ============================

    setupClickTracking() {
        document.addEventListener('click', (event) => {
            this.updateActivity();
            
            try {
                const target = event.target;
                const clickData = {
                    timestamp: new Date().toISOString(),
                    element: this.getElementInfo(target),
                    position: {
                        x: event.clientX,
                        y: event.clientY,
                        pageX: event.pageX,
                        pageY: event.pageY
                    },
                    page: this.getCurrentUrl(),
                    queryParams: this.getQueryParams(),
                    hashParams: this.getHashParams(),
                    targetUrl: target.href || null,
                    eventType: event.type,
                    altKey: event.altKey,
                    ctrlKey: event.ctrlKey,
                    shiftKey: event.shiftKey,
                    metaKey: event.metaKey
                };

                // Verificar se é clique em link que muda query/hash
                if (target.tagName === 'A' && target.href) {
                    this.analyzeLinkClick(target, clickData);
                }

                // Classificar tipo de interação
                if (target.tagName === 'BUTTON' || 
                    target.getAttribute('role') === 'button' ||
                    target.classList.contains('btn') ||
                    /button/i.test(target.className)) {
                    this.trackButtonInteraction(target, clickData);
                } else if (target.tagName === 'A') {
                    this.trackLinkClick(target, clickData);
                } else if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
                    // Ignorar cliques em inputs (tratados no form tracking)
                    return;
                }

                this.sessionData.clicks.push(clickData);
                
                // Salvar a cada 10 cliques para performance
                if (this.sessionData.clicks.length % 10 === 0) {
                    this.saveToLocalStorage();
                }
                
            } catch (error) {
                this.trackError({
                    type: 'click_tracking',
                    message: error.message,
                    element: event.target?.tagName
                });
            }
        }, true);
    }

    analyzeLinkClick(link, clickData) {
        try {
            const linkUrl = link.href;
            const currentUrl = this.getCurrentUrl();
            
            // Verificar se é link interno
            if (linkUrl.includes(window.location.origin)) {
                const linkUrlObj = new URL(linkUrl);
                const currentUrlObj = new URL(currentUrl);
                
                // Verificar mudanças nos parâmetros
                if (linkUrlObj.search !== currentUrlObj.search) {
                    clickData.queryChange = true;
                    clickData.newQueryParams = Object.fromEntries(linkUrlObj.searchParams);
                }
                
                if (linkUrlObj.hash !== currentUrlObj.hash) {
                    clickData.hashChange = true;
                    clickData.newHash = linkUrlObj.hash;
                }
            }
        } catch (error) {
            // Ignorar erros de parsing de URL
        }
    }

    getElementInfo(element) {
        try {
            return {
                tagName: element.tagName.toLowerCase(),
                id: element.id || null,
                className: element.className || '',
                name: element.name || null,
                text: element.textContent?.trim().substring(0, 150) || '',
                value: element.value || null,
                type: element.type || null,
                role: element.getAttribute('role'),
                'aria-label': element.getAttribute('aria-label'),
                'data-track': element.getAttribute('data-track'),
                'data-testid': element.getAttribute('data-testid'),
                'data-cy': element.getAttribute('data-cy'),
                placeholder: element.getAttribute('placeholder'),
                href: element.href || null,
                src: element.src || null
            };
        } catch (error) {
            return {
                error: 'Não foi possível obter informações do elemento',
                tagName: 'unknown'
            };
        }
    }

    trackButtonInteraction(button, clickData) {
        const buttonData = {
            ...clickData,
            interactionType: 'button_click',
            buttonType: this.getButtonType(button),
            buttonState: button.disabled ? 'disabled' : 'enabled',
            buttonAction: button.getAttribute('type') || 'button',
            formId: button.form ? button.form.id : null
        };

        this.sessionData.buttonInteractions.push(buttonData);
        this.debug(`Botão clicado: ${button.textContent?.trim() || button.id || 'sem-texto'}`);
    }

    getButtonType(button) {
        const classList = button.className.toLowerCase();
        
        if (classList.includes('primary')) return 'primary';
        if (classList.includes('secondary')) return 'secondary';
        if (classList.includes('danger')) return 'danger';
        if (classList.includes('warning')) return 'warning';
        if (classList.includes('success')) return 'success';
        if (classList.includes('info')) return 'info';
        if (button.getAttribute('type') === 'submit') return 'submit';
        if (button.getAttribute('type') === 'reset') return 'reset';
        
        return 'default';
    }

    trackLinkClick(link, clickData) {
        const linkData = {
            ...clickData,
            interactionType: 'link_click',
            linkText: link.textContent?.trim().substring(0, 100) || '',
            linkDestination: link.href,
            isExternal: !link.href.includes(window.location.hostname),
            isDownload: link.download !== undefined,
            target: link.target || '_self',
            hasQueryParams: link.href.includes('?'),
            hasHash: link.href.includes('#')
        };

        this.sessionData.clicks.push(linkData);
    }

    // ============================
    // TRACKING DE MENU
    // ============================

    setupMenuTracking() {
        // Hover em menus
        document.addEventListener('mouseover', (event) => {
            const target = event.target;
            if (this.isMenuElement(target)) {
                this.trackMenuInteraction('menu_hover', target);
            }
        });

        // Clicks em menus
        document.addEventListener('click', (event) => {
            const target = event.target;
            if (this.isMenuElement(target)) {
                this.trackMenuInteraction('menu_click', target);
            }
        });

        // Menu mobile/toggle
        document.addEventListener('touchstart', (event) => {
            const target = event.target;
            if (this.isMenuElement(target)) {
                this.trackMenuInteraction('menu_touch', target);
            }
        });
    }

    isMenuElement(element) {
        if (!element || !element.tagName) return false;
        
        const tag = element.tagName.toLowerCase();
        const role = element.getAttribute('role');
        const classList = element.className.toLowerCase();
        
        return (
            tag === 'nav' ||
            role === 'menu' ||
            role === 'menuitem' ||
            role === 'navigation' ||
            classList.includes('menu') ||
            classList.includes('navbar') ||
            classList.includes('navigation') ||
            element.hasAttribute('data-menu') ||
            element.closest('[role="menu"], nav, .menu, .navbar') !== null
        );
    }

    trackMenuInteraction(action, element) {
        const menuData = {
            timestamp: new Date().toISOString(),
            action: action,
            element: this.getElementInfo(element),
            menuPath: this.getMenuPath(element),
            page: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams(),
            menuType: this.getMenuType(element)
        };

        this.sessionData.menuInteractions.push(menuData);
        this.debug(`Interação com menu: ${action} - ${menuData.menuPath}`);
        
        this.saveToLocalStorage();
    }

    getMenuPath(element) {
        const path = [];
        let current = element;
        
        while (current && current !== document.body) {
            const text = current.textContent?.trim();
            const id = current.id;
            const dataMenu = current.getAttribute('data-menu');
            
            if (dataMenu) {
                path.unshift(dataMenu);
            } else if (id && id.includes('menu')) {
                path.unshift(id);
            } else if (text && text.length < 50) {
                path.unshift(text);
            }
            
            current = current.parentElement;
        }
        
        return path.join(' > ') || 'unknown';
    }

    getMenuType(element) {
        const classList = element.className.toLowerCase();
        
        if (classList.includes('dropdown')) return 'dropdown';
        if (classList.includes('hamburger')) return 'hamburger';
        if (classList.includes('sidebar')) return 'sidebar';
        if (classList.includes('navbar')) return 'navbar';
        if (classList.includes('context')) return 'context';
        
        return 'standard';
    }

    // ============================
    // TRACKING DE ÁREAS E TEMPO NA TELA
    // ============================

    setupAreaTracking() {
        // Tracking de visibilidade da página
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.trackScreenTime('page_hidden');
            } else {
                this.startScreenTracking('page_visible');
            }
        });

        // Observer para áreas específicas
        this.setupIntersectionObserver();
        
        // Iniciar tracking da página atual
        this.startScreenTracking('initial_load');
    }

    setupIntersectionObserver() {
        if (!('IntersectionObserver' in window)) {
            this.debug('IntersectionObserver não suportado');
            return;
        }

        const areaObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    const areaId = entry.target.getAttribute('data-track-area') || 
                                   entry.target.id || 
                                   `area_${Math.random().toString(36).substr(2, 5)}`;
                    
                    if (entry.isIntersecting) {
                        this.startAreaTracking(areaId, entry.target);
                    } else {
                        this.stopAreaTracking(areaId);
                    }
                });
            },
            {
                threshold: [0.1, 0.5, 0.9],
                rootMargin: '50px'
            }
        );

        document.querySelectorAll('[data-track-area]').forEach(el => {
            areaObserver.observe(el);
        });

        const areaClasses = ['.main-content', '.sidebar', '.header', '.footer', '.hero', '.featured'];
        areaClasses.forEach(className => {
            document.querySelectorAll(className).forEach(el => {
                if (!el.hasAttribute('data-track-area')) {
                    el.setAttribute('data-track-area', className.replace('.', ''));
                    areaObserver.observe(el);
                }
            });
        });

        this.areaObserver = areaObserver;
    }

    startScreenTracking(reason = 'user_action') {
        if (this.currentScreen !== 'page') {
            this.trackScreenTime();
            
            this.currentScreen = 'page';
            this.screenStartTime = Date.now();
            
            this.debug(`Iniciando tracking da página. Razão: ${reason}`);
        }
    }

    startAreaTracking(areaId, element = null) {
        if (this.currentArea === areaId) return;
        
        this.stopAreaTracking(this.currentArea);
        
        this.currentArea = areaId;
        this.areaStartTime = Date.now();
        
        const areaInfo = {
            id: areaId,
            element: element ? this.getElementInfo(element) : null,
            timestamp: new Date().toISOString(),
            page: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams()
        };
        
        if (!this.sessionData.timeOnScreen[areaId]) {
            this.sessionData.timeOnScreen[areaId] = {
                totalTime: 0,
                entries: [],
                lastEntry: areaInfo
            };
        }
        
        this.sessionData.timeOnScreen[areaId].entries.push({
            action: 'enter',
            ...areaInfo
        });
        
        this.debug(`Entrou na área: ${areaId}`);
    }

    stopAreaTracking(areaId) {
        if (!areaId || !this.sessionData.timeOnScreen[areaId]) return;
        
        const areaData = this.sessionData.timeOnScreen[areaId];
        const entryTime = this.areaStartTime || Date.now();
        const exitTime = Date.now();
        const timeSpent = exitTime - entryTime;
        
        areaData.totalTime += timeSpent;
        areaData.lastEntry = {
            ...areaData.lastEntry,
            exitTime: new Date().toISOString(),
            timeSpent: timeSpent
        };
        
        areaData.entries.push({
            action: 'exit',
            timestamp: new Date().toISOString(),
            timeSpent: timeSpent,
            page: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams()
        });
        
        this.debug(`Saiu da área: ${areaId}. Tempo: ${timeSpent}ms`);
        
        if (this.currentArea === areaId) {
            this.currentArea = null;
            this.areaStartTime = null;
        }
        
        this.saveToLocalStorage();
    }

    trackScreenTime(reason = 'user_action') {
        if (this.screenStartTime && this.currentScreen) {
            const endTime = Date.now();
            const timeSpent = endTime - this.screenStartTime;
            
            const screenId = this.currentScreen;
            
            if (!this.sessionData.timeOnScreen[screenId]) {
                this.sessionData.timeOnScreen[screenId] = {
                    totalTime: 0,
                    entries: [],
                    lastEntry: null
                };
            }
            
            this.sessionData.timeOnScreen[screenId].totalTime += timeSpent;
            
            if (this.sessionData.timeOnScreen[screenId].entries.length === 0) {
                this.sessionData.timeOnScreen[screenId].entries.push({
                    action: 'enter',
                    timestamp: new Date(this.screenStartTime).toISOString(),
                    reason: 'initial',
                    page: this.getCurrentUrl(),
                    queryParams: this.getQueryParams(),
                    hashParams: this.getHashParams()
                });
            }
            
            this.sessionData.timeOnScreen[screenId].entries.push({
                action: 'exit',
                timestamp: new Date(endTime).toISOString(),
                reason: reason,
                timeSpent: timeSpent,
                page: this.getCurrentUrl(),
                queryParams: this.getQueryParams(),
                hashParams: this.getHashParams()
            });
            
            this.sessionData.timeOnScreen[screenId].lastEntry = {
                exitTime: new Date(endTime).toISOString(),
                timeSpent: timeSpent,
                reason: reason
            };
            
            this.debug(`Tempo na tela ${screenId}: ${timeSpent}ms. Razão: ${reason}`);
        }
        
        this.screenStartTime = null;
        this.currentScreen = null;
    }

    // ============================
    // TRACKING DE SCROLL
    // ============================

    setupScrollTracking() {
        let scrollTimeout;
        let lastScrollY = window.scrollY;
        let maxScroll = 0;
        
        window.addEventListener('scroll', () => {
            this.updateActivity();
            
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(() => {
                const currentScroll = window.scrollY;
                const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
                const scrollPercentage = scrollHeight > 0 ? 
                    Math.round((currentScroll / scrollHeight) * 100) : 0;
                
                if (Math.abs(scrollPercentage - this.scrollDepth) >= 10) {
                    this.trackScroll(scrollPercentage);
                    this.scrollDepth = scrollPercentage;
                }
                
                if (currentScroll > maxScroll) {
                    maxScroll = currentScroll;
                    this.sessionData.maxScrollDepth = Math.round((maxScroll / scrollHeight) * 100);
                }
                
                lastScrollY = currentScroll;
            }, 200);
        }, { passive: true });
    }

    trackScroll(depth) {
        const scrollData = {
            timestamp: new Date().toISOString(),
            depth: depth,
            position: window.scrollY,
            pageHeight: document.documentElement.scrollHeight,
            viewportHeight: window.innerHeight,
            page: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams()
        };
        
        this.sessionData.scrollEvents.push(scrollData);
        this.debug(`Scroll depth: ${depth}%`);
        
        if (this.sessionData.scrollEvents.length % 5 === 0) {
            this.saveToLocalStorage();
        }
    }

    // ============================
    // TRACKING DE FORMULÁRIOS
    // ============================

    setupFormTracking() {
        document.addEventListener('focusin', (event) => {
            const target = event.target;
            if (this.isFormElement(target)) {
                this.trackFormInteraction('focus', target);
            }
        });

        document.addEventListener('focusout', (event) => {
            const target = event.target;
            if (this.isFormElement(target)) {
                this.trackFormInteraction('blur', target);
            }
        });

        document.addEventListener('change', (event) => {
            const target = event.target;
            if (this.isFormElement(target)) {
                this.trackFormInteraction('change', target);
            }
        });

        document.addEventListener('submit', (event) => {
            const target = event.target;
            if (target.tagName === 'FORM') {
                this.trackFormSubmission(target);
            }
        }, true);
    }

    isFormElement(element) {
        const formTags = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'];
        return formTags.includes(element.tagName) || element.tagName === 'FORM';
    }

    trackFormInteraction(action, element) {
        const isSensitive = element.type === 'password' || 
                           element.getAttribute('autocomplete') === 'off' ||
                           element.name?.toLowerCase().includes('password') ||
                           element.name?.toLowerCase().includes('senha') ||
                           element.name?.toLowerCase().includes('credit') ||
                           element.name?.toLowerCase().includes('card');
        
        const formData = {
            timestamp: new Date().toISOString(),
            action: action,
            element: {
                tagName: element.tagName.toLowerCase(),
                type: element.type || null,
                name: element.name || null,
                id: element.id || null,
                placeholder: element.placeholder || null,
                required: element.required || false,
                formId: element.form ? element.form.id : null
            },
            value: isSensitive ? '[PROTECTED]' : (element.value || '').substring(0, 100),
            page: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams(),
            formName: element.form ? element.form.name || element.form.id : 'unknown'
        };
        
        this.sessionData.formInteractions.push(formData);
        
        if (action === 'submit') {
            this.saveToLocalStorage();
        }
    }

    trackFormSubmission(form) {
        const formData = {
            timestamp: new Date().toISOString(),
            action: 'form_submit',
            form: {
                id: form.id || null,
                name: form.name || null,
                method: form.method || 'get',
                action: form.action || null,
                elements: Array.from(form.elements)
                    .filter(el => el.name)
                    .map(el => ({
                        name: el.name,
                        type: el.type,
                        required: el.required
                    }))
            },
            page: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams(),
            redirectsTo: form.action || null
        };
        
        this.sessionData.formInteractions.push(formData);
        this.debug(`Formulário submetido: ${form.id || form.name || 'unnamed'}`);
        this.saveToLocalStorage();
    }

    // ============================
    // TRACKING DE ERROS
    // ============================

    setupErrorTracking() {
        window.addEventListener('error', (event) => {
            this.trackError({
                type: 'javascript_error',
                message: event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno,
                error: event.error?.toString(),
                timestamp: new Date().toISOString(),
                page: this.getCurrentUrl(),
                queryParams: this.getQueryParams(),
                hashParams: this.getHashParams()
            });
        });

        window.addEventListener('unhandledrejection', (event) => {
            this.trackError({
                type: 'promise_rejection',
                reason: event.reason?.toString(),
                timestamp: new Date().toISOString(),
                page: this.getCurrentUrl(),
                queryParams: this.getQueryParams(),
                hashParams: this.getHashParams()
            });
        });

        window.addEventListener('error', (event) => {
            const target = event.target;
            if (target && target.tagName) {
                this.trackError({
                    type: 'resource_error',
                    resourceType: target.tagName.toLowerCase(),
                    src: target.src || target.href,
                    timestamp: new Date().toISOString(),
                    page: this.getCurrentUrl(),
                    queryParams: this.getQueryParams(),
                    hashParams: this.getHashParams()
                });
            }
        }, true);
    }

    trackError(errorData) {
        if (this.sessionData.errors.length >= 100) {
            this.sessionData.errors.shift();
        }
        
        this.sessionData.errors.push(errorData);
        this.debug(`Erro registrado: ${errorData.type} - ${errorData.message || errorData.reason}`);
        
        this.saveToLocalStorage();
    }

    // ============================
    // TRACKING DE PERFORMANCE
    // ============================

    setupPerformanceTracking() {
        if (!window.performance || !window.performance.timing) {
            this.debug('Performance API não disponível');
            return;
        }

        window.addEventListener('load', () => {
            setTimeout(() => {
                this.capturePerformanceMetrics();
            }, 0);
        });

        setInterval(() => {
            this.captureRuntimeMetrics();
        }, 30000);
    }

    capturePerformanceMetrics() {
        try {
            const perf = window.performance.timing;
            const now = Date.now();
            
            const metrics = {
                timestamp: new Date().toISOString(),
                dnsLookup: perf.domainLookupEnd - perf.domainLookupStart,
                tcpConnect: perf.connectEnd - perf.connectStart,
                serverResponse: perf.responseEnd - perf.requestStart,
                domInteractive: perf.domInteractive - perf.navigationStart,
                domComplete: perf.domComplete - perf.navigationStart,
                loadEvent: perf.loadEventEnd - perf.navigationStart,
                firstPaint: this.getFirstPaintTime(),
                firstContentfulPaint: this.getFirstContentfulPaintTime(),
                largestContentfulPaint: this.getLargestContentfulPaintTime(),
                cumulativeLayoutShift: this.getCLS(),
                firstInputDelay: this.getFID(),
                timeToFirstByte: perf.responseStart - perf.navigationStart,
                pageLoadTime: perf.loadEventEnd - perf.navigationStart,
                url: this.getCurrentUrl(),
                queryParams: this.getQueryParams(),
                hashParams: this.getHashParams()
            };
            
            this.sessionData.performance = metrics;
            
            if (this.sessionData.pageViews.length > 0) {
                const lastPageView = this.sessionData.pageViews[this.sessionData.pageViews.length - 1];
                lastPageView.loadTime = metrics.pageLoadTime;
            }
            
            this.debug(`Performance: ${metrics.pageLoadTime}ms para carregar`);
            this.saveToLocalStorage();
            
        } catch (error) {
            this.trackError({
                type: 'performance_tracking',
                message: error.message
            });
        }
    }

    getFirstPaintTime() {
        const entry = performance.getEntriesByName('first-paint')[0];
        return entry ? entry.startTime : null;
    }

    getFirstContentfulPaintTime() {
        const entry = performance.getEntriesByName('first-contentful-paint')[0];
        return entry ? entry.startTime : null;
    }

    getLargestContentfulPaintTime() {
        const entries = performance.getEntriesByName('largest-contentful-paint');
        return entries.length > 0 ? entries[entries.length - 1].startTime : null;
    }

    getCLS() {
        let cls = 0;
        try {
            const entries = performance.getEntriesByName('layout-shift');
            entries.forEach(entry => {
                if (!entry.hadRecentInput) {
                    cls += entry.value;
                }
            });
        } catch (e) {}
        return cls;
    }

    getFID() {
        const entries = performance.getEntriesByName('first-input');
        return entries.length > 0 ? entries[0].processingStart - entries[0].startTime : null;
    }

    captureRuntimeMetrics() {
        const metrics = {
            timestamp: new Date().toISOString(),
            memory: window.performance.memory ? {
                usedJSHeapSize: window.performance.memory.usedJSHeapSize,
                totalJSHeapSize: window.performance.memory.totalJSHeapSize
            } : null,
            navigation: {
                redirectCount: window.performance.navigation.redirectCount,
                type: window.performance.navigation.type
            },
            timing: performance.now(),
            url: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams()
        };
        
        if (!this.sessionData.performance.runtime) {
            this.sessionData.performance.runtime = [];
        }
        
        this.sessionData.performance.runtime.push(metrics);
        
        if (this.sessionData.performance.runtime.length > 100) {
            this.sessionData.performance.runtime.shift();
        }
    }

    // ============================
    // TRACKING DE ATIVIDADE
    // ============================

    setupActivityTracking() {
        const activityEvents = [
            'mousemove', 'keydown', 'click', 'scroll', 
            'touchstart', 'touchmove', 'touchend'
        ];
        
        activityEvents.forEach(event => {
            document.addEventListener(event, () => {
                this.updateActivity();
            }, { passive: true });
        });
    }

    // ============================
    // PERSISTÊNCIA DE DADOS
    // ============================

    saveToLocalStorage() {
        try {
            const dataToSave = this.prepareDataForStorage();
            const dataStr = JSON.stringify(dataToSave);
            
            if (dataStr.length > 5 * 1024 * 1024) {
                this.cleanOldData();
            }
            
            localStorage.setItem(this.config.localStorageKey, dataStr);
            
        } catch (error) {
            console.warn('Não foi possível salvar dados no localStorage:', error);
            this.saveEssentialData();
        }
    }

    prepareDataForStorage() {
        const data = { ...this.sessionData };
        
        const maxItems = 1000;
        ['clicks', 'menuInteractions', 'formInteractions', 'scrollEvents', 'urlHistory', 'queryParamsHistory', 'hashHistory'].forEach(key => {
            if (data[key] && data[key].length > maxItems) {
                data[key] = data[key].slice(-maxItems);
            }
        });
        
        data._metadata = {
            version: '2.0.0',
            lastUpdated: new Date().toISOString(),
            dataSize: JSON.stringify(data).length,
            urlFeatures: {
                queryTracking: this.config.trackQueryParams,
                hashTracking: this.config.trackHashChanges,
                urlChangeTracking: this.config.trackUrlChanges
            }
        };
        
        return data;
    }

    cleanOldData() {
        ['clicks', 'menuInteractions', 'buttonInteractions', 'formInteractions', 'scrollEvents', 'errors', 'urlHistory', 'queryParamsHistory', 'hashHistory'].forEach(key => {
            if (this.sessionData[key] && this.sessionData[key].length > 500) {
                this.sessionData[key] = this.sessionData[key].slice(-500);
            }
        });
        
        this.debug('Dados antigos limpos para economizar espaço');
    }

    saveEssentialData() {
        const essentialData = {
            sessionId: this.sessionData.sessionId,
            startTime: this.sessionData.startTime,
            userInfo: this.sessionData.userInfo,
            pageViews: this.sessionData.pageViews.slice(-10),
            timeOnScreen: this.sessionData.timeOnScreen,
            currentUrl: this.getCurrentUrl(),
            currentQuery: this.getQueryParams(),
            currentHash: this.getHashParams()
        };
        
        try {
            localStorage.setItem(this.config.localStorageKey + '_essential', JSON.stringify(essentialData));
        } catch (error) {
            console.error('Falha ao salvar dados essenciais:', error);
        }
    }

    loadFromLocalStorage() {
        try {
            const dataStr = localStorage.getItem(this.config.localStorageKey);
            if (dataStr) {
                const savedData = JSON.parse(dataStr);
                
                this.sessionData = {
                    ...this.sessionData,
                    ...savedData,
                    clicks: [...(savedData.clicks || []), ...this.sessionData.clicks],
                    menuInteractions: [...(savedData.menuInteractions || []), ...this.sessionData.menuInteractions],
                    buttonInteractions: [...(savedData.buttonInteractions || []), ...this.sessionData.buttonInteractions],
                    formInteractions: [...(savedData.formInteractions || []), ...this.sessionData.formInteractions],
                    scrollEvents: [...(savedData.scrollEvents || []), ...this.sessionData.scrollEvents],
                    errors: [...(savedData.errors || []), ...this.sessionData.errors],
                    urlHistory: [...(savedData.urlHistory || []), ...this.sessionData.urlHistory],
                    queryParamsHistory: [...(savedData.queryParamsHistory || []), ...this.sessionData.queryParamsHistory],
                    hashHistory: [...(savedData.hashHistory || []), ...this.sessionData.hashHistory],
                    pageViews: [...(savedData.pageViews || []), ...this.sessionData.pageViews]
                };
                
                this.debug('Dados carregados do localStorage');
            }
        } catch (error) {
            console.warn('Não foi possível carregar dados do localStorage:', error);
        }
    }

    // ============================
    // EXPORTAÇÃO E ENVIO DE DADOS
    // ============================

    exportData(format = 'json') {
        this.endSession();
        
        const data = this.prepareExportData();
        
        switch (format.toLowerCase()) {
            case 'json':
                return JSON.stringify(data, null, 2);
            case 'csv':
                return this.convertToCSV(data);
            case 'array':
                return data;
            default:
                return data;
        }
    }

    prepareExportData() {
        // Analisar padrões de query params
        const queryPatterns = this.analyzeQueryPatterns();
        const hashPatterns = this.analyzeHashPatterns();
        
        return {
            ...this.sessionData,
            urlAnalysis: {
                queryPatterns: queryPatterns,
                hashPatterns: hashPatterns,
                mostCommonQueryParams: this.getMostCommonQueryParams(),
                mostCommonHashValues: this.getMostCommonHashValues(),
                uniqueUrls: this.getUniqueUrls(),
                queryParamEvolution: this.getQueryParamEvolution()
            },
            summary: {
                totalClicks: this.sessionData.clicks.length,
                totalMenuInteractions: this.sessionData.menuInteractions.length,
                totalButtonClicks: this.sessionData.buttonInteractions.length,
                totalForms: this.sessionData.formInteractions.filter(f => f.action === 'form_submit').length,
                totalErrors: this.sessionData.errors.length,
                totalPageViews: this.sessionData.pageViews.length,
                totalUrlChanges: this.sessionData.urlHistory.length,
                totalQueryChanges: this.sessionData.queryParamsHistory.length,
                totalHashChanges: this.sessionData.hashHistory.length,
                totalSessionTime: this.sessionData.totalSessionTime || 
                                 (new Date() - new Date(this.sessionData.startTime)),
                areasTracked: Object.keys(this.sessionData.timeOnScreen).length
            },
            exportTime: new Date().toISOString(),
            exportFormat: 'frontend-data-collector-v2'
        };
    }

    analyzeQueryPatterns() {
        const patterns = {};
        
        this.sessionData.pageViews.forEach(pageView => {
            const params = pageView.queryParams;
            const paramKeys = Object.keys(params).sort().join(',');
            
            if (paramKeys) {
                if (!patterns[paramKeys]) {
                    patterns[paramKeys] = {
                        keys: paramKeys,
                        count: 0,
                        exampleParams: params,
                        urls: []
                    };
                }
                
                patterns[paramKeys].count++;
                patterns[paramKeys].urls.push(pageView.url);
            }
        });
        
        // Ordenar por frequência
        return Object.values(patterns)
            .sort((a, b) => b.count - a.count)
            .slice(0, 10); // Top 10 padrões
    }

    analyzeHashPatterns() {
        const patterns = {};
        
        this.sessionData.pageViews.forEach(pageView => {
            const hash = pageView.hashParams;
            if (Object.keys(hash).length > 0) {
                const hashKey = JSON.stringify(hash);
                
                if (!patterns[hashKey]) {
                    patterns[hashKey] = {
                        hash: hash,
                        count: 0,
                        urls: []
                    };
                }
                
                patterns[hashKey].count++;
                patterns[hashKey].urls.push(pageView.url);
            }
        });
        
        return Object.values(patterns)
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);
    }

    getMostCommonQueryParams() {
        const paramCounts = {};
        
        this.sessionData.pageViews.forEach(pageView => {
            Object.keys(pageView.queryParams).forEach(param => {
                paramCounts[param] = (paramCounts[param] || 0) + 1;
            });
        });
        
        return Object.entries(paramCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([param, count]) => ({ param, count }));
    }

    getMostCommonHashValues() {
        const hashCounts = {};
        
        this.sessionData.pageViews.forEach(pageView => {
            const hash = pageView.hashParams;
            if (hash.fragment) {
                hashCounts[hash.fragment] = (hashCounts[hash.fragment] || 0) + 1;
            }
        });
        
        return Object.entries(hashCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([hash, count]) => ({ hash, count }));
    }

    getUniqueUrls() {
        const urls = new Set();
        this.sessionData.pageViews.forEach(pageView => {
            urls.add(pageView.urlWithoutParams || pageView.url);
        });
        return Array.from(urls);
    }

    getQueryParamEvolution() {
        const evolution = {};
        
        this.sessionData.queryParamsHistory.forEach(change => {
            Object.keys(change.addedParams || {}).forEach(param => {
                if (!evolution[param]) {
                    evolution[param] = {
                        firstSeen: change.timestamp,
                        lastSeen: change.timestamp,
                        values: new Set()
                    };
                }
                evolution[param].lastSeen = change.timestamp;
                evolution[param].values.add(change.addedParams[param]);
            });
        });
        
        return evolution;
    }

    convertToCSV(data) {
        let csv = 'Tipo,Dados\n';
        csv += `Sessão ID,${data.sessionId}\n`;
        csv += `Início,${data.startTime}\n`;
        csv += `Fim,${data.endTime || 'ativa'}\n`;
        csv += `URL Atual,${this.getCurrentUrl()}\n`;
        csv += `Query Params,${JSON.stringify(this.getQueryParams())}\n`;
        csv += `Hash Params,${JSON.stringify(this.getHashParams())}\n`;
        csv += `Total Cliques,${data.clicks.length}\n`;
        csv += `Total URLs Únicas,${data.urlAnalysis.uniqueUrls.length}\n`;
        
        return csv;
    }

    async sendToBackend(endpoint, options = {}) {
        const defaultOptions = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Data-Source': 'frontend-collector'
            },
            compress: true,
            batchSize: 50
        };

        const config = { ...defaultOptions, ...options };
        const data = this.exportData('json');
        
        try {
            if (navigator.sendBeacon && config.method === 'POST') {
                const blob = new Blob([data], { type: 'application/json' });
                const success = navigator.sendBeacon(endpoint, blob);
                
                if (success) {
                    this.debug('Dados enviados via sendBeacon');
                    this.clearLocalData();
                    return { success: true, method: 'beacon' };
                }
            }
            
            const response = await fetch(endpoint, {
                method: config.method,
                headers: config.headers,
                body: config.compress ? this.compressData(data) : data
            });
            
            if (response.ok) {
                this.debug('Dados enviados com sucesso');
                this.clearLocalData();
                return { success: true, method: 'fetch', status: response.status };
            } else {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
        } catch (error) {
            this.trackError({
                type: 'data_export',
                message: `Falha ao enviar dados: ${error.message}`,
                endpoint: endpoint,
                url: this.getCurrentUrl(),
                queryParams: this.getQueryParams(),
                hashParams: this.getHashParams()
            });
            
            return { 
                success: false, 
                error: error.message,
                dataSaved: true
            };
        }
    }

    compressData(data) {
        return JSON.stringify(JSON.parse(data));
    }

    clearLocalData() {
        localStorage.removeItem(this.config.localStorageKey);
        localStorage.removeItem(this.config.localStorageKey + '_essential');
        
        this.sessionData.clicks = [];
        this.sessionData.menuInteractions = [];
        this.sessionData.buttonInteractions = [];
        this.sessionData.formInteractions = [];
        this.sessionData.scrollEvents = [];
        this.sessionData.errors = [];
        this.sessionData.urlHistory = [];
        this.sessionData.queryParamsHistory = [];
        this.sessionData.hashHistory = [];
        
        this.debug('Dados locais limpos após envio');
    }

    // ============================
    // MANIPULAÇÃO DE DESCARGA
    // ============================

    setupUnloadHandler() {
        window.addEventListener('beforeunload', () => {
            this.endSession();
            this.saveToLocalStorage();
            
            if (this.config.sendOnUnload) {
                this.sendToBackend(this.config.endpoint || '/api/analytics');
            }
        });
    }

    // ============================
    // UTILITÁRIOS
    // ============================

    debug(message) {
        if (this.config.debugMode) {
            console.log(`[DataCollector] ${message}`);
        }
    }

    getStats() {
        const currentUrl = this.getCurrentUrl();
        const queryParams = this.getQueryParams();
        const hashParams = this.getHashParams();
        
        return {
            sessionId: this.sessionData.sessionId,
            sessionDuration: this.sessionData.totalSessionTime || 
                           (new Date() - new Date(this.sessionData.startTime)),
            currentUrl: currentUrl,
            queryParams: queryParams,
            hashParams: hashParams,
            queryParamCount: Object.keys(queryParams).length,
            hashParamCount: Object.keys(hashParams).length,
            clicks: this.sessionData.clicks.length,
            menuInteractions: this.sessionData.menuInteractions.length,
            buttonInteractions: this.sessionData.buttonInteractions.length,
            formInteractions: this.sessionData.formInteractions.length,
            errors: this.sessionData.errors.length,
            pageViews: this.sessionData.pageViews.length,
            urlChanges: this.sessionData.urlHistory.length,
            queryChanges: this.sessionData.queryParamsHistory.length,
            hashChanges: this.sessionData.hashHistory.length,
            currentArea: this.currentArea,
            areasTracked: Object.keys(this.sessionData.timeOnScreen).length,
            lastActivity: new Date(this.lastActivity).toLocaleTimeString(),
            dataSize: JSON.stringify(this.sessionData).length
        };
    }

    reset() {
        this.endSession();
        this.clearLocalData();
        
        this.sessionData.sessionId = this.generateSessionId();
        this.sessionData.startTime = new Date().toISOString();
        this.sessionData.endTime = null;
        
        this.debug('Sistema reinicializado');
    }

    // ============================
    // MÉTODOS PÚBLICOS
    // ============================

    start() {
        if (!this.isInitialized) {
            this.initialize();
        } else {
            this.debug('Sistema já está rodando');
        }
    }

    stop() {
        this.endSession();
        
        if (this.areaObserver) {
            this.areaObserver.disconnect();
        }
        
        if (this.sessionTimer) {
            clearInterval(this.sessionTimer);
        }
        
        if (this.queryParamCheckInterval) {
            clearInterval(this.queryParamCheckInterval);
        }
        
        if (this.urlPollingInterval) {
            clearInterval(this.urlPollingInterval);
        }
        
        this.isInitialized = false;
        this.debug('Sistema parado');
    }

    trackCustomEvent(eventName, data = {}) {
        const customEvent = {
            timestamp: new Date().toISOString(),
            eventName: eventName,
            ...data,
            page: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams()
        };
        
        if (!this.sessionData.customEvents) {
            this.sessionData.customEvents = [];
        }
        
        this.sessionData.customEvents.push(customEvent);
        this.saveToLocalStorage();
        
        this.debug(`Evento customizado: ${eventName}`);
        
        return customEvent;
    }

    setUser(id, properties = {}) {
        this.sessionData.user = {
            id: id,
            ...properties,
            identifiedAt: new Date().toISOString()
        };
        
        this.saveToLocalStorage();
        this.debug(`Usuário identificado: ${id}`);
    }

    setMetadata(key, value) {
        if (!this.sessionData.metadata) {
            this.sessionData.metadata = {};
        }
        
        this.sessionData.metadata[key] = value;
        this.saveToLocalStorage();
        this.debug(`Metadata atualizado: ${key} = ${value}`);
    }

    // ============================
    // MÉTODOS ESPECÍFICOS PARA QUERY/HASH
    // ============================

    getCurrentQueryParam(paramName) {
        const params = this.getQueryParams();
        return params[paramName];
    }

    getCurrentHashValue() {
        const hash = this.getHashParams();
        return hash.fragment || null;
    }

    trackQueryParamUsage(paramName, value, context = {}) {
        const usageData = {
            timestamp: new Date().toISOString(),
            paramName: paramName,
            paramValue: value,
            url: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams(),
            ...context
        };
        
        if (!this.sessionData.queryParamUsage) {
            this.sessionData.queryParamUsage = [];
        }
        
        this.sessionData.queryParamUsage.push(usageData);
        this.saveToLocalStorage();
        
        this.debug(`Uso de query param registrado: ${paramName}=${value}`);
        
        return usageData;
    }

    trackHashNavigation(hashValue, source = 'manual') {
        const navData = {
            timestamp: new Date().toISOString(),
            hashValue: hashValue,
            source: source,
            url: this.getCurrentUrl(),
            queryParams: this.getQueryParams(),
            hashParams: this.getHashParams()
        };
        
        if (!this.sessionData.hashNavigations) {
            this.sessionData.hashNavigations = [];
        }
        
        this.sessionData.hashNavigations.push(navData);
        this.saveToLocalStorage();
        
        this.debug(`Navegação por hash registrada: ${hashValue} (${source})`);
        
        return navData;
    }

    getUrlAnalytics() {
        return {
            urlHistory: this.sessionData.urlHistory.slice(-20), // Últimas 20 mudanças
            queryParamHistory: this.sessionData.queryParamsHistory.slice(-20),
            hashHistory: this.sessionData.hashHistory.slice(-20),
            mostUsedQueryParams: this.getMostCommonQueryParams(),
            mostUsedHashValues: this.getMostCommonHashValues(),
            queryParamPatterns: this.analyzeQueryPatterns(),
            hashPatterns: this.analyzeHashPatterns()
        };
    }
}

// ============================
// INICIALIZAÇÃO AUTOMÁTICA
// ============================

if (typeof window !== 'undefined') {
    window.FrontendDataCollector = FrontendDataCollector;
    
    document.addEventListener('DOMContentLoaded', () => {
        if (window.ENABLE_DATA_COLLECTOR !== false) {
            window.dataCollector = new FrontendDataCollector({
                debugMode: window.DEBUG_MODE || false,
                sendOnUnload: true,
                endpoint: window.DATA_COLLECTOR_ENDPOINT || '/api/analytics',
                trackQueryParams: true,
                trackHashChanges: true,
                trackUrlChanges: true
            });
            
            window.dataCollector.start();
        }
    });
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = FrontendDataCollector;
}

// ============================
// EXEMPLO DE USO
// ============================

/*
// 1. Inicialização
const collector = new FrontendDataCollector({
    debugMode: true,
    trackQueryParams: true,
    trackHashChanges: true
});
collector.start();

// 2. Monitorar query params específicos
const userId = collector.getCurrentQueryParam('userId');
if (userId) {
    collector.trackQueryParamUsage('userId', userId, {
        action: 'user_identified'
    });
}

// 3. Monitorar hash changes
const currentHash = collector.getCurrentHashValue();
if (currentHash) {
    collector.trackHashNavigation(currentHash, 'page_load');
}

// 4. Obter analytics de URL
const urlAnalytics = collector.getUrlAnalytics();
console.log('URL Analytics:', urlAnalytics);

// 5. Exemplo de página com query params
// URL: https://exemplo.com/produtos?categoria=eletronicos&ordenar=preco&pagina=2#detalhes
// O sistema irá capturar:
// - Query params: {categoria: 'eletronicos', ordenar: 'preco', pagina: '2'}
// - Hash params: {fragment: 'detalhes'}
// - Todas as mudanças nesses valores

// 6. Configuração para excluir params sensíveis
const collectorSeguro = new FrontendDataCollector({
    excludedQueryParams: ['token', 'password', 'credit_card'],
    excludedHashParams: ['access_token', 'secret']
});
*/

// ============================
// FIM DO SISTEMA
// ============================