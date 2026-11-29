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
    saveCanvas(canvas);
}

function saveCanvas(canvas) {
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

// Keep words together where possible while still fitting long catalogue codes.
function wrapCell(ctx, value, maxWidth) {
    const lines = [];
    let line = '';
    for (const word of String(value).trim().split(/\s+/)) {
        const next = line ? line + ' ' + word : word;
        if (ctx.measureText(next).width <= maxWidth) {
            line = next;
            continue;
        }
        if (line) lines.push(line);
        line = '';
        for (const character of word) {
            if (line && ctx.measureText(line + character).width > maxWidth) {
                lines.push(line);
                line = '';
            }
            line += character;
        }
    }
    return [...lines, line];
}

export function downloadQuoteTable({ title, fromLabel, toLabel, columns, rows, summary }) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const width = 1120;
    const margin = 50;
    const tableWidth = width - margin * 2;
    const columnWidths = [120, 230, 286, 138, 92, 154];
    const lineHeight = 28;
    const rowPadding = 14;
    const bodyFont = '21px system-ui, sans-serif';
    const headingFont = '600 19px system-ui, sans-serif';
    const wrapRow = (values, font) => {
        ctx.font = font;
        const cells = values.map((value, index) => wrapCell(ctx, value, columnWidths[index] - rowPadding * 2));
        return { cells, height: Math.max(...cells.map(cell => cell.length)) * lineHeight + rowPadding * 2 };
    };
    const header = wrapRow(columns, headingFont);
    const body = rows.map(row => wrapRow(row, bodyFont));
    const start = 206;
    const tableHeight = header.height + body.reduce((sum, row) => sum + row.height, 0);
    const height = start + tableHeight + summary.length * 44 + 90;
    const scale = 1.5;
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.scale(scale, scale);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, width, 9);
    ctx.font = '800 35px system-ui, sans-serif';
    ctx.fillText('PepMake', margin, 58);
    ctx.font = '650 30px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#102a34';
    ctx.fillText(title, width - margin, 58);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#f3f8f8';
    ctx.fillRect(margin, 104, tableWidth, 76);
    ctx.fillStyle = '#48616a';
    ctx.font = headingFont;
    ctx.fillText(fromLabel, margin + 20, 126);
    ctx.fillText(toLabel, margin + 390, 126);
    ctx.fillStyle = '#102a34';
    ctx.font = bodyFont;
    ctx.fillText('PepMake', margin + 20, 153);
    ctx.fillStyle = '#cbdadb';
    ctx.fillRect(margin + 390, 161, tableWidth - 420, 1);

    function drawRow(row, y, isHeader, index = 0) {
        ctx.fillStyle = isHeader ? '#0f4d50' : index % 2 ? '#f4f8f8' : '#ffffff';
        ctx.fillRect(margin, y, tableWidth, row.height);
        ctx.font = isHeader ? headingFont : bodyFont;
        let x = margin;
        row.cells.forEach((lines, i) => {
            const numeric = i >= 3;
            ctx.textAlign = numeric ? 'right' : 'left';
            ctx.fillStyle = isHeader ? '#ffffff' : '#102a34';
            lines.forEach((line, j) => {
                ctx.fillText(line, numeric ? x + columnWidths[i] - rowPadding : x + rowPadding, y + rowPadding + lineHeight * (j + 0.5));
            });
            x += columnWidths[i];
        });
        ctx.fillStyle = '#d8e5e5';
        ctx.fillRect(margin, y + row.height - 1, tableWidth, 1);
        return y + row.height;
    }

    let y = drawRow(header, start, true);
    body.forEach((row, index) => { y = drawRow(row, y, false, index); });
    y += 26;
    summary.forEach(([label, value], index) => {
        const isTotal = index === summary.length - 1;
        if (isTotal) {
            ctx.fillStyle = '#e5f3f1';
            ctx.fillRect(width - margin - 505, y, 505, 44);
        }
        ctx.fillStyle = isTotal ? '#0a5b52' : '#102a34';
        ctx.font = isTotal ? '700 23px system-ui, sans-serif' : bodyFont;
        ctx.textAlign = 'left';
        ctx.fillText(label, width - margin - 485, y + 22, 312);
        ctx.textAlign = 'right';
        ctx.fillText(value, width - margin - 20, y + 22, 152);
        y += 44;
    });
    saveCanvas(canvas);
}
