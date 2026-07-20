/* app.js - PEPMAKE Brand Interactive Control System */

document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================
    // 1. 全局导航平滑滚动定位补偿
    // ==========================================
    const headerHeight = 72;
    const scrollLinks = document.querySelectorAll('a[href^="#"]');
    
    scrollLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - headerHeight;
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // ==========================================
    // 2. 产品页面 (products.html) 规格与询价弹窗联动逻辑
    // ==========================================
    const inquiryModal = document.getElementById('inquiryModal');
    const modalProductName = document.getElementById('modalProductName');
    const modalProductInput = document.getElementById('modalProductInput');
    const modalDetailsTextarea = document.getElementById('modalDetails');
    const modalInquiryForm = document.getElementById('modalInquiryForm');
    const modalSuccess = document.getElementById('modalSuccess');
    const modalSubmittedEmail = document.getElementById('modalSubmittedEmail');
    const modalQtyInput = document.getElementById('modalQty');
    
    // 规格选择按钮点击交互
    const specButtons = document.querySelectorAll('.spec-btn');
    specButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const selector = btn.closest('.spec-selector');
            const card = btn.closest('.product-card');
            
            // 切换 active 状态
            selector.querySelectorAll('.spec-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // 获取规格数据
            const price = btn.getAttribute('data-price');
            const qty = btn.getAttribute('data-qty');
            
            // 更新卡片上的价格与单位展示
            const priceNumber = card.querySelector('.price-number');
            const priceUnit = card.querySelector('.price-unit');
            if (priceNumber) priceNumber.textContent = price;
            if (priceUnit) priceUnit.textContent = `/ ${qty}`;
            
            // 同步更新下单按钮上的已选规格属性
            const actionBtn = card.querySelector('.btn-card-action');
            if (actionBtn) {
                actionBtn.setAttribute('data-selected-qty', qty);
            }
        });
    });
    
    // 打开弹窗
    const cardButtons = document.querySelectorAll('.btn-card-action');
    cardButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const productName = btn.getAttribute('data-product');
            const selectedQty = btn.getAttribute('data-selected-qty') || '10mg';
            
            if (inquiryModal && modalProductName && modalProductInput && modalDetailsTextarea) {
                // 更新弹窗中文案
                modalProductName.textContent = productName;
                modalProductInput.value = productName;
                
                // 自动同步规格至弹窗的数量输入框
                if (modalQtyInput) {
                    modalQtyInput.value = selectedQty;
                }
                
                // 预填以“你”为中心的询价描述，带上具体规格
                modalDetailsTextarea.value = `你好，我正在为我的项目规划采购【${productName}】（规格：${selectedQty}）。请协助我核算针对该规格下的报价单，并随货提供专属检测的 HPLC 及质谱验证谱图。`;
                
                // 激活弹窗显隐
                inquiryModal.classList.add('active');
                
                // 自动聚焦到姓名输入框
                setTimeout(() => {
                    const firstInput = document.getElementById('modalUserName');
                    if (firstInput) firstInput.focus();
                }, 300);
            }
        });
    });
    
    // 关闭弹窗的辅助函数
    const closeModal = () => {
        if (inquiryModal) {
            inquiryModal.classList.remove('active');
            // 延迟重置表单状态，防闪烁
            setTimeout(() => {
                if (modalInquiryForm && modalSuccess) {
                    modalInquiryForm.reset();
                    modalInquiryForm.classList.remove('hidden');
                    modalInquiryForm.style.opacity = '1';
                    modalSuccess.classList.add('hidden');
                }
            }, 350);
        }
    };

    // 点击关闭按钮 / 背景遮罩关闭
    const modalCloseBtn = document.querySelector('.modal-close');
    const modalSuccessCloseBtn = document.querySelector('.modal-success-close');
    
    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
    if (modalSuccessCloseBtn) modalSuccessCloseBtn.addEventListener('click', closeModal);
    
    if (inquiryModal) {
        inquiryModal.addEventListener('click', (e) => {
            if (e.target === inquiryModal) {
                closeModal();
            }
        });
    }

    // 产品弹窗表单提交
    if (modalInquiryForm) {
        modalInquiryForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const emailVal = document.getElementById('modalUserEmail').value;
            if (modalSubmittedEmail) modalSubmittedEmail.textContent = emailVal;
            
            // 动效淡出
            modalInquiryForm.style.opacity = '0';
            setTimeout(() => {
                modalInquiryForm.classList.add('hidden');
                if (modalSuccess) {
                    modalSuccess.classList.remove('hidden');
                }
            }, 300);
        });
    }

    // ==========================================
    // 3. 定制合成页 (custom.html) 交互式序列计算器
    // ==========================================
    const peptideSeqTextarea = document.getElementById('peptideSeq');
    const peptideVisualChain = document.getElementById('peptideVisualChain');
    const seqLenSpan = document.getElementById('seqLen');
    const seqWeightSpan = document.getElementById('seqWeight');
    const customInquiryForm = document.getElementById('customInquiryForm');
    const customSuccess = document.getElementById('customSuccess');
    const customSubmittedEmail = document.getElementById('customSubmittedEmail');
    const btnResetCustom = document.getElementById('btnResetCustom');
    
    // 氨基酸单字母与平均分子量对照 (大致估算)
    const aaWeights = {
        'A': 71.08, 'R': 156.19, 'N': 114.10, 'D': 115.09, 'C': 103.14,
        'Q': 128.13, 'E': 129.12, 'G': 57.05,  'H': 137.14, 'I': 113.16,
        'L': 113.16, 'K': 128.17, 'M': 131.19, 'F': 147.18, 'P': 97.12,
        'S': 87.08,  'T': 101.10, 'W': 186.21, 'Y': 163.18, 'V': 99.13
    };

    if (peptideSeqTextarea && peptideVisualChain) {
        peptideSeqTextarea.addEventListener('input', () => {
            // 清理字符：只保留英文字母，转为大写
            let rawSeq = peptideSeqTextarea.value.toUpperCase().replace(/[^A-Z]/g, '');
            peptideSeqTextarea.value = rawSeq;
            
            const len = rawSeq.length;
            seqLenSpan.textContent = len;
            
            // 计算分子量 (累加分子量 + 水分子结合补偿量 18.02)
            if (len === 0) {
                seqWeightSpan.textContent = '0.00 M.W.';
                peptideVisualChain.innerHTML = '<span class="visual-placeholder">请在上方输入氨基酸序列以观察你的多肽结构...</span>';
                return;
            }
            
            let totalWeight = 18.02;
            for (let i = 0; i < len; i++) {
                const char = rawSeq[i];
                totalWeight += (aaWeights[char] || 110.00); // 未知字符用平均值 110 补足
            }
            seqWeightSpan.textContent = totalWeight.toFixed(2) + ' M.W.';
            
            // 实时渲染多肽分子链
            peptideVisualChain.innerHTML = '';
            
            // 最多渲染 12 个节点以防排版溢出
            const maxNodes = 12;
            const nodesCount = Math.min(len, maxNodes);
            
            for (let i = 0; i < nodesCount; i++) {
                const char = rawSeq[i];
                
                // 创建氨基酸珠节点
                const node = document.createElement('div');
                node.classList.add('peptide-node');
                node.textContent = char;
                
                // 给特殊修饰或特定氨基酸(如半胱氨酸C、赖氨酸K)着色，增加视觉趣味
                if (char === 'C' || char === 'K' || char === 'H' || char === 'Y') {
                    node.classList.add('peptide-node-colored');
                }
                
                peptideVisualChain.appendChild(node);
                
                // 如果后面还有节点，加入键链接
                if (i < nodesCount - 1) {
                    const link = document.createElement('div');
                    link.classList.add('peptide-link');
                    peptideVisualChain.appendChild(link);
                }
            }
            
            // 如果超出最大显示限制，末尾显示额外加号指示
            if (len > maxNodes) {
                const link = document.createElement('div');
                link.classList.add('peptide-link');
                peptideVisualChain.appendChild(link);
                
                const extraNode = document.createElement('div');
                extraNode.classList.add('peptide-node');
                extraNode.classList.add('peptide-node-colored');
                extraNode.style.fontSize = '0.8rem';
                extraNode.textContent = `+${len - maxNodes}`;
                peptideVisualChain.appendChild(extraNode);
            }
        });
    }

    // ==========================================
    // 4. 定制页面单选参数按钮同步逻辑
    // ==========================================
    const setupSelector = (selectorId, hiddenInputId) => {
        const container = document.getElementById(selectorId);
        const hiddenInput = document.getElementById(hiddenInputId);
        
        if (container && hiddenInput) {
            const buttons = container.querySelectorAll('.btn-selector');
            buttons.forEach(btn => {
                btn.addEventListener('click', () => {
                    buttons.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    
                    // 同步选定值到隐藏域，随表单发送
                    const val = btn.getAttribute('data-purity') || btn.getAttribute('data-qty');
                    hiddenInput.value = val;
                });
            });
        }
    };
    
    setupSelector('puritySelector', 'selectedPurity');
    setupSelector('quantitySelector', 'selectedQty');

    // 修饰复选框变化同步
    const modCheckboxes = document.querySelectorAll('input[name="modification"]');
    const selectedModsInput = document.getElementById('selectedMods');
    
    const updateModsValue = () => {
        if (!selectedModsInput) return;
        const checkedList = [];
        modCheckboxes.forEach(cb => {
            if (cb.checked) checkedList.push(cb.value);
        });
        selectedModsInput.value = checkedList.length > 0 ? checkedList.join(', ') : '无特别修饰';
    };
    
    modCheckboxes.forEach(cb => {
        cb.addEventListener('change', updateModsValue);
    });

    // 定制询价单提交
    if (customInquiryForm) {
        customInquiryForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            // 获取用户邮箱
            const emailVal = document.getElementById('customUserEmail').value;
            if (customSubmittedEmail) customSubmittedEmail.textContent = emailVal;
            
            // 动效淡出
            customInquiryForm.style.opacity = '0';
            setTimeout(() => {
                customInquiryForm.classList.add('hidden');
                if (customSuccess) {
                    customSuccess.classList.remove('hidden');
                }
            }, 300);
        });
    }

    // 重置定制界面
    if (btnResetCustom && customInquiryForm && customSuccess) {
        btnResetCustom.addEventListener('click', () => {
            customInquiryForm.reset();
            
            // 重置计算器展示
            if (peptideSeqTextarea) peptideSeqTextarea.value = '';
            if (seqLenSpan) seqLenSpan.textContent = '0';
            if (seqWeightSpan) seqWeightSpan.textContent = '0.00 M.W.';
            if (peptideVisualChain) {
                peptideVisualChain.innerHTML = '<span class="visual-placeholder">请在上方输入氨基酸序列以观察你的多肽结构...</span>';
            }
            
            // 重置参数按钮为激活状态默认值
            document.querySelectorAll('.btn-selector').forEach(b => b.classList.remove('active'));
            
            const defaultPurityBtn = document.querySelector('[data-purity^="98%+"]');
            const defaultQtyBtn = document.querySelector('[data-qty^="1-4"]');
            
            if (defaultPurityBtn) defaultPurityBtn.classList.add('active');
            if (defaultQtyBtn) defaultQtyBtn.classList.add('active');
            
            const selectedPurity = document.getElementById('selectedPurity');
            const selectedQty = document.getElementById('selectedQty');
            const selectedMods = document.getElementById('selectedMods');
            
            if (selectedPurity) selectedPurity.value = '98%+ (高纯级)';
            if (selectedQty) selectedQty.value = '1-4 mg';
            if (selectedMods) selectedMods.value = '无特别修饰';
            
            // 界面还原
            customSuccess.classList.add('hidden');
            customInquiryForm.classList.remove('hidden');
            setTimeout(() => {
                customInquiryForm.style.opacity = '1';
                customInquiryForm.style.transform = 'scale(1)';
            }, 50);
        });
    }

    // ==========================================
    // 5. HPLC 色谱图滚动进入视口加载一次动画逻辑
    // ==========================================
    const hplcContainer = document.querySelector('.assurance-chart-container');
    if (hplcContainer && 'IntersectionObserver' in window) {
        const hplcObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate');
                    hplcObserver.unobserve(entry.target); // 仅加载一次
                }
            });
        }, {
            threshold: 0.15 // 当 15% 的卡片进入视口时触发
        });
        hplcObserver.observe(hplcContainer);
    } else if (hplcContainer) {
        // 降级处理：若浏览器不支持 IntersectionObserver，则直接加载动画
        hplcContainer.classList.add('animate');
    }
});

