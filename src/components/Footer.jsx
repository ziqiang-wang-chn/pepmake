import React from 'react';

export default function Footer({ currentRoute }) {
    const isHome = currentRoute === '#/' || currentRoute === '';
    
    return (
        <footer className="footer">
            <div class="footer-container">
                <div class="footer-brand">
                    <div class="logo">
                        <svg class="logo-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="6" cy="12" r="4" fill="#0d9488" />
                            <line x1="9.5" y1="12" x2="14.5" y2="12" stroke="#0d9488" stroke-width="2" />
                            <circle cx="18" cy="12" r="3.5" fill="#0ea5e9" />
                        </svg>
                        <span class="logo-text">PEPMAKE</span>
                    </div>
                    <p class="footer-copy-note">专注为你交付高纯度、高稳定性的肽类精品。</p>
                </div>
                
                <div class="footer-links">
                    <div class="footer-link-group">
                        <span class="footer-group-title">你的通道</span>
                        <a href="#/products" class="footer-link">你的产品目录</a>
                        <a href="#/custom" class="footer-link">你的多肽定制</a>
                        <a href={isHome ? "#assurance" : "#/#assurance"} class="footer-link">你的品质保障</a>
                    </div>
                    <div class="footer-link-group">
                        <span class="footer-group-title">支持</span>
                        <a href="mailto:support@pepmake.com" class="footer-link">support@pepmake.com</a>
                    </div>
                </div>
            </div>
            <div class="footer-bottom">
                <div class="footer-bottom-container">
                    <p class="copyright">&copy; 2026 PepMake. 保留你的所有权利。本站所示多肽产品主要用于项目研发和个人健康保障，请在专业人员指导下使用。</p>
                    <div class="footer-legal">
                        <a href="#" class="legal-link">隐私政策</a>
                        <a href="#" class="legal-link">服务条款</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
