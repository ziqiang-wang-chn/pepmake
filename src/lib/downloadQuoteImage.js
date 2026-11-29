export function downloadImage(lines) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 960;
    const font = '24px system-ui, sans-serif';
    ctx.font = font;
    const wrapped = lines.flatMap(line => {
        const parts = [];
        let current = '';
        for (const character of line) {
            if (ctx.measureText(current + character).width > 864) {
                parts.push(current);
                current = '';
            }
            current += character;
        }
        return [...parts, current];
    });
    canvas.height = 120 + wrapped.length * 36;
    ctx.fillStyle = '#f4f8f8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#11363a';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('PEPMAKE', 48, 58);
    ctx.font = font;
    wrapped.forEach((line, i) => ctx.fillText(line, 48, 105 + i * 36));
    canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'PEPMAKE-quote.png';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
}
