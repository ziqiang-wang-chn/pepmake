import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Products from './pages/Products';
import Custom from './pages/Custom';

function App() {
    const [currentRoute, setCurrentRoute] = useState(window.location.hash || '#/');

    useEffect(() => {
        const handleHashChange = () => {
            setCurrentRoute(window.location.hash || '#/');
            // 路由改变时，自动将视口平滑滚动回顶部，以优化单页切换体验
            window.scrollTo({ top: 0, behavior: 'instant' });
        };
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    // 截取 Hash 中 "?" 之前的主路径，例如 "#/products?product=BPC-157" 会解析为 "#/products"
    const getCleanPath = (hash) => {
        const path = hash.split('?')[0];
        return path || '#/';
    };

    const cleanPath = getCleanPath(currentRoute);

    const renderPage = () => {
        if (cleanPath === '#/products') {
            return <Products />;
        } else if (cleanPath === '#/custom') {
            return <Custom />;
        } else {
            return <Home />;
        }
    };

    return (
        <>
            <Header currentRoute={currentRoute} />
            <main>
                {renderPage()}
            </main>
            <Footer currentRoute={currentRoute} />
        </>
    );
}

export default App;
