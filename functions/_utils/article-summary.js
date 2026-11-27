/** English editorial abstract generation for article publication. */

const ARTICLE_MODEL = env => env.DEEPSEEK_ARTICLE_MODEL || 'deepseek-flash';

class SummaryError extends Error {
    constructor(code, message) {
        super(message);
        this.name = 'SummaryError';
        this.code = code;
    }
}

const providerCode = error => {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') return 'PROVIDER_TIMEOUT';
    const status = String(error?.message || '').match(/HTTP (\d+)/)?.[1];
    if (status) return Number(status) >= 500 || status === '429' ? 'PROVIDER_HTTP' : 'PROVIDER_REQUEST';
    return 'PROVIDER_FAILED';
};

async function requestArticleJson(env, messages, maxTokens, timeout) {
    if (!env.DEEPSEEK_API_KEY) throw new SummaryError('PROVIDER_CONFIG', 'DEEPSEEK_API_KEY 未配置');
    try {
        const response = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            signal: AbortSignal.timeout(timeout),
            headers: {
                Authorization: 'Bearer ' + env.DEEPSEEK_API_KEY,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: ARTICLE_MODEL(env),
                response_format: { type: 'json_object' },
                max_tokens: maxTokens,
                thinking: { type: 'disabled' },
                messages,
            }),
        });
        if (!response.ok) throw new Error('DeepSeek HTTP ' + response.status);
        const choice = (await response.json()).choices?.[0];
        if (choice?.finish_reason !== 'stop' || !choice.message?.content?.trim()) {
            throw new SummaryError('PROVIDER_TRUNCATED', 'DeepSeek 返回为空或已截断');
        }
        return JSON.parse(choice.message.content);
    } catch (error) {
        if (error instanceof SummaryError) throw error;
        if (error instanceof SyntaxError) throw new SummaryError('PROVIDER_JSON', 'DeepSeek 返回的 JSON 无法解析');
        throw new SummaryError(providerCode(error), error.message || 'DeepSeek 请求失败');
    }
}

export async function summarizeEnglishArticle(env, source) {
    const result = await requestArticleJson(env, [{
        role: 'system',
        content: 'Read the full English article supplied as data. Write a concise English editorial abstract in two or three plain-text sentences capturing its central topic, conclusions and important limitations. Preserve the strength of the original claims. Omit procedural details, and do not add facts or promotional claims. Return a JSON object with one field, "excerpt".',
    }, {
        role: 'user',
        content: JSON.stringify({ title: source.title, content: source.content }),
    }], 512, 60000);
    const excerpt = typeof result?.excerpt === 'string' ? result.excerpt.trim() : '';
    if (!excerpt || excerpt.length > 1200) throw new Error('DeepSeek 未返回有效的英文摘要');
    return excerpt;
}
