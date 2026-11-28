export function articleSchema(article, blogPath = "/blog") {
    return {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        'inLanguage': 'en',
        'mainEntityOfPage': 'https://pepmake.com' + blogPath + '/' + encodeURIComponent(article.slug),
        'headline': article.title,
        'description': article.excerpt,
        ...(article.image ? { image: [new URL(article.image, 'https://pepmake.com').href] } : {}),
        'datePublished': article.publishedAt,
        'author': {
            '@type': 'Person',
            'name': article.author,
            'jobTitle': article.authorRole
        },
        'publisher': {
            '@id': 'https://pepmake.com/#organization',
            '@type': 'Organization',
            'name': 'PEPMAKE',
            'logo': {
                '@type': 'ImageObject',
                'url': 'https://pepmake.com/r2/favicon.svg'
            }
        }
    };
}

export function articleBreadcrumbs(article, listTitle, blogPath = "/blog") {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': [
            { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': 'https://pepmake.com/' },
            { '@type': 'ListItem', 'position': 2, 'name': listTitle, 'item': 'https://pepmake.com' + blogPath },
            { '@type': 'ListItem', 'position': 3, 'name': article.title, 'item': 'https://pepmake.com' + blogPath + '/' + encodeURIComponent(article.slug) }
        ]
    };
}
