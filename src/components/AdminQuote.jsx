import { downloadImage } from '../lib/downloadQuoteImage.js';
import { useEffect, useState } from 'react';
import { countriesList } from '../config/shippingCountries.js';
import { buildCatalog, codeLabel, findSpecByStrength, lookupProduct, quoteProductLine } from '../lib/quoteCatalog.js';
import './AdminQuote.css';

const blank = { code: '', name: '', spec: '', price: '', quantity: 1, weight: '' };
const usd = cents => 'USD ' + (cents / 100).toFixed(2);
const usd1 = cents => 'USD ' + (cents / 100).toFixed(1);
const cents = value => Math.round(Number(value) * 100);
const quoteCountries = countriesList.filter(item => item.code !== 'OTHER');
const fields = [
    ['code', '简称'], ['name', '全称'], ['spec', '规格'], ['price', '单价 USD'],
    ['quantity', '数量'], ['weight', '单件 kg'],
];

function quoteMatches(catalog, code) {
    const { product, strength, entry } = lookupProduct(catalog, code);
    const specs = entry ? [entry]
        : !product ? catalog.entries.filter(spec => String(spec.specId) === code)
        : strength == null ? product.specs : findSpecByStrength(product.specs, strength);
    return specs.filter(spec => spec.saleable).map(spec => ({
        code: codeLabel(spec),
        name: spec.name,
        spec: spec.specLabel,
        price: spec.priceCents / 100,
        weight: spec.unitWeight,
    }));
}

export default function AdminQuote() {
    const [input, setInput] = useState('');
    const [rows, setRows] = useState([]);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [destination, setDestination] = useState('');
    const [shipping, setShipping] = useState(null);
    const [shippingServiceId, setShippingServiceId] = useState('');
    const [shippingError, setShippingError] = useState('');
    const selectedCountry = quoteCountries.find(item => {
        const input = destination.trim().toLowerCase();
        return [item.code, item.name, `${item.name} (${item.code})`].some(value => value.toLowerCase() === input);
    });
    const country = selectedCountry?.code;
    const unmatched = rows.filter(row => row.matches?.length === 0);
    const validRows = rows.length > 0 && rows.every(row => !row.matches && row.code.trim() && row.name.trim() &&
        String(row.spec).trim() && row.price !== '' && Number(row.price) >= 0 &&
        Number.isSafeInteger(Number(row.quantity)) && Number(row.quantity) > 0 &&
        row.weight !== '' && Number.isFinite(Number(row.weight)) && Number(row.weight) > 0);
    const subtotal = rows.reduce((sum, row) => sum + (cents(row.price) || 0) * (Number(row.quantity) || 0), 0);
    const weight = rows.reduce((sum, row) => sum + (Number(row.weight) || 0) * (Number(row.quantity) || 0), 0);
    const validShippingInputs = weight >= 0.005 && weight <= 9999 && subtotal <= 99999900;
    const query = country && validRows && validShippingInputs
        ? new URLSearchParams({ country, subtotal: subtotal / 100, weight: weight.toFixed(2) }).toString()
        : '';
    const rate = shipping?.query === query ? shipping.data : null;
    const shippingOptions = Array.isArray(rate?.options) ? rate.options : [];
    const selectedService = shippingOptions.find(option => option.id === shippingServiceId)
        || shippingOptions.find(option => option.id === rate?.recommendedServiceId)
        || shippingOptions[0]
        || null;

    useEffect(() => {
        if (!query) return;
        const controller = new AbortController();
        setShipping(null);
        setShippingError('');
        fetch('/api/shipping/rates?' + query, { signal: controller.signal })
            .then(async response => {
                const data = await response.json();
                if (!response.ok || !data.success || !Number.isFinite(data.shippingFee)) throw Error();
                if (!controller.signal.aborted) setShipping({ query, data });
            })
            .catch(() => {
                if (!controller.signal.aborted) setShippingError('无法获取运费，请重新选择国家或修改报价后重试。');
            });
        return () => controller.abort();
    }, [query]);

    async function lookup(event) {
        event.preventDefault();
        setMessage('');
        setRows([]);
        setShipping(null);
        setShippingServiceId('');
        const lines = input.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        if (!lines.length || lines.length > 100) {
            setMessage('请输入 1 至 100 行商品，每行格式为「数量 简称」。');
            return;
        }
        const parsed = lines.map(line => line.match(/^(\d+)\s+(\S+)$/));
        if (parsed.some(match => !match || !Number.isSafeInteger(Number(match[1])) || Number(match[1]) < 1)) {
            setMessage('每行需要正整数数量和产品简称，例如 03 rt20。');
            return;
        }
        setBusy(true);
        try {
            const response = await fetch('/api/products', { cache: 'no-store' });
            const data = await response.json();
            if (!response.ok || !data.success) throw Error();
            const catalog = buildCatalog(data.products);
            setRows(parsed.map(([, quantity, code]) => {
                const matches = quoteMatches(catalog, code);
                const base = { ...blank, id: crypto.randomUUID(), code, inputCode: code, quantity: Number(quantity) };
                return matches.length === 1 ? { ...base, ...matches[0] } : { ...base, matches };
            }));
        } catch {
            setMessage('无法读取商品目录，请重试。');
        } finally {
            setBusy(false);
        }
    }

    function edit(id, changes) {
        setRows(previous => previous.map(row => row.id === id ? { ...row, ...changes } : row));
    }

    const delivery = selectedService?.estimatedDays || 'To be confirmed';
    const channel = selectedService?.channelName || rate?.rule?.channelName || 'Shipping method to be confirmed';
    const selectedShippingCents = selectedService ? cents(selectedService.shippingFee) : cents(rate?.shippingFee || 0);
    const total = rate ? subtotal + selectedShippingCents : null;
    const lines = [
        'Quotation',
        '',
        ...rows.map(row => `${row.code} | ${row.name} | ${row.spec} | ${usd(cents(row.price))} × ${row.quantity} = ${usd(cents(row.price) * row.quantity)}`),
        '',
        'Product subtotal: ' + usd(subtotal),
        'Package weight: ' + weight.toFixed(2) + ' kg',
        'Destination: ' + selectedCountry?.name,
        'Shipping: ' + channel + ' · ' + usd1(selectedShippingCents),
        'Estimated transit: ' + delivery,
        'Total: ' + usd1(total),
    ];
    const copyLines = [
        ...lines.slice(0, 2),
        ...rows.map(row => quoteProductLine(row.quantity, row.inputCode || row.code)),
        ...lines.slice(2 + rows.length),
    ];

    return (
        <section className="admin-quote">
            <header className="admin-quote-header">
                <a href="/" className="admin-quote-brand">PEPMAKE</a>
                <h1>客户报价</h1>
                <p>批量查价、核算运费，生成可发送给客户的报价。</p>
            </header>
            <form className="admin-quote-card admin-quote-lookup" onSubmit={lookup}>
                <label>商品清单
                    <span>每行输入数量和产品简称，例如 03 rt20。</span>
                    <textarea value={input} onChange={event => setInput(event.target.value)} rows={3} placeholder={'03 rt20\n01 cu50'} />
                </label>
                <button className="btn btn-primary" disabled={busy}>{busy ? '查询中…' : '生成报价表'}</button>
            </form>
            <div className="admin-quote-card">
                <div className="admin-quote-card-heading">
                    <h2>报价明细</h2>
                    <button className="btn btn-secondary" type="button" onClick={() => setRows(previous => [...previous, { ...blank, id: crypto.randomUUID() }])}>添加自定义商品</button>
                </div>
                {unmatched.length > 0 && <p className="admin-quote-alert" role="alert">
                    商品未匹配：{unmatched.map(row => row.code || '空简称').join('、')}。请核对简称后重新查询，或明确转为自定义商品。
                </p>}
                {!rows.length && <p className="admin-quote-empty">生成报价表后，商品和规格会显示在这里。</p>}
            {rows.length > 0 &&
            <div className="admin-quote-table">
                <table>
                    <thead><tr>{fields.map(([key, label]) => <th key={key}>{label}</th>)}<th>小计</th><th>操作</th></tr></thead>
                    <tbody>{rows.map(row => (
                        <tr key={row.id} className={row.matches?.length === 0 ? 'admin-quote-unmatched' : undefined}>
                            {fields.map(([key, label]) => <td key={key} data-label={label}>
                                <input aria-label={label} type={['quantity', 'weight', 'price'].includes(key) ? 'number' : 'text'}
                                    min={key === 'quantity' ? 1 : 0} step={key === 'quantity' ? 1 : 'any'} value={row[key]}
                                    onChange={event => edit(row.id, key === 'code'
                                        ? { code: event.target.value, inputCode: event.target.value }
                                        : { [key]: event.target.value })} />
                                {key === 'code' && row.matches?.length === 0 && <small>未匹配</small>}
                                {key === 'spec' && row.matches?.length > 0 && (
                                    <select aria-label="选择匹配规格" defaultValue="" onChange={event => {
                                        const match = event.target.value === '' ? null : row.matches[Number(event.target.value)];
                                        if (match) edit(row.id, { ...match, matches: undefined });
                                    }}>
                                        <option value="">选择匹配规格</option>
                                        {row.matches.map((match, index) => <option key={index} value={index}>{match.name} · {match.spec} · {usd(cents(match.price))}</option>)}
                                    </select>
                                )}
                            </td>)}
                            <td data-label="小计">{row.matches ? '—' : usd((cents(row.price) || 0) * (Number(row.quantity) || 0))}</td>
                            <td className="admin-quote-row-actions">
                                {row.matches?.length === 0 && <button type="button" onClick={() => edit(row.id, { matches: undefined })}>转自定义</button>}
                                <button type="button" onClick={() => setRows(previous => previous.filter(item => item.id !== row.id))}>删除</button>
                            </td>
                        </tr>
                    ))}</tbody>
                </table>
            </div>}
            </div>
            <div className="admin-quote-card admin-quote-summary">
            <h2>运费与总价</h2>
            <label className="admin-quote-destination">目的地
                <input list="quote-destinations" value={destination} onChange={event => setDestination(event.target.value)}
                    placeholder="输入国家名或代码，例如 Brazil / BR" autoComplete="off" />
                <datalist id="quote-destinations">
                    {quoteCountries.map(item => <option key={item.code} value={`${item.name} (${item.code})`} />)}
                </datalist>
            </label>
            {destination.trim() && !selectedCountry && <p>请从建议中选择国家，或输入完整国家名或代码。</p>}
            <dl className="admin-quote-totals">
                <div><dt>商品小计</dt><dd>{usd(subtotal)}</dd></div>
                <div><dt>包裹重量</dt><dd>{weight.toFixed(2)} kg</dd></div>
                <div><dt>含运费总价</dt><dd>{rate ? usd1(total) : '待计算'}</dd></div>
            </dl>
            {rows.length > 0 && !validRows && <p>请补齐每行商品、规格、价格、数量和重量。</p>}
            {validRows && !validShippingInputs && <p>重量或金额超出结账运费接口的计算范围。</p>}
            {query && !rate && <p>{shippingError || '正在计算运费…'}</p>}
            {rate && <>
                <fieldset>
                    <legend>可用物流</legend>
                    {shippingOptions.length === 0 && <p>该目的地暂无可用物流，请联系我们人工报价。</p>}
                    {shippingOptions.map(option => (
                        <label className="admin-quote-shipping" key={option.id}>
                            <input type="radio" name="quote-shipping" checked={selectedService?.id === option.id}
                                onChange={() => setShippingServiceId(option.id)} />
                            {option.carrierName === option.channelName ? option.channelName : `${option.carrierName} · ${option.channelName}`} · 运费 {usd1(cents(option.shippingFee))} · 预计时效 {option.estimatedDays || '待确认'} · {option.includesDuties ? '含关税' : '关税到付'}
                            {option.id === rate.recommendedServiceId ? ' · 推荐' : ''}
                        </label>
                    ))}
                </fieldset>
                {Number.isFinite(Number(rate.exchangeRate)) && (
                    <p>汇率 USD/CNY {Number(rate.exchangeRate).toFixed(4)} · 每单含 ${Number(rate.markupUsd ?? 5).toFixed(0)} 操作费{rate.exchangeRateStale ? ' · 使用最近一次可用汇率' : ''}</p>
                )}
            </>}
            <div className="admin-quote-actions">
            <button className="btn btn-primary" disabled={!rate} onClick={async () => {
                try {
                    await navigator.clipboard.writeText('PEPMAKE\n' + copyLines.join('\n'));
                    setMessage('已复制报价文字。');
                } catch {
                    setMessage('剪贴板不可用，请手动复制下方预览。');
                }
            }}>复制 WhatsApp 报价</button>
            <button className="btn btn-secondary" disabled={!rate} onClick={() => downloadImage(lines)}>下载报价 PNG</button>
            </div>
            {message && <p role="status">{message}</p>}
            {rate && <details><summary>查看报价文字</summary><pre>{'PEPMAKE\n' + copyLines.join('\n')}</pre></details>}
            </div>
        </section>
    );
}
