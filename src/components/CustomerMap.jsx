import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import feedback from '../data/feedback';
import { mapLocations } from '../data/mapLocations';
import CountryFlagSVG from './CountryFlagSVG';
import world from '../data/worldDots.json';

const feedbackById = new Map(feedback.map(entry => [entry.id, entry]));

function placeMarkers(records) {
    const markers = [];
    for (const person of records) {
        const [lon, lat] = mapLocations[person.code];
        const centerX = (lon + 180) * world.width / 360;
        const centerY = (90 - lat) * 500 / 180;
        let x = centerX;
        let y = centerY;
        // Small offsets separate nearby records while preserving their country as the geographic reference.
        for (let offset = 0; markers.some(marker => Math.hypot(marker.x - x, marker.y - y) < 36); offset++) {
            const radius = 36 * (1 + Math.floor(offset / 8));
            const angle = offset * Math.PI / 4;
            x = centerX + radius * Math.cos(angle);
            y = centerY + radius * Math.sin(angle);
        }
        markers.push({ person, x, y });
    }
    return markers;
}

export default function CustomerMap({ lang }) {
    const [records, setRecords] = useState([]);
    const [activeId, setActiveId] = useState(null);
    const es = lang === 'es';
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    const markers = placeMarkers(records);
    const active = markers.find(marker => marker.person.id === activeId);
    const entry = active && feedbackById.get(active.person.feedback_id);

    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/customer-map', { signal: controller.signal })
            .then(response => response.ok ? response.json() : null)
            .then(data => {
                if (data?.success && Array.isArray(data.records)) setRecords(data.records.filter(record => Object.hasOwn(mapLocations, record.code)));
            })
            .catch(() => {});
        return () => controller.abort();
    }, []);

    return (
        <section className="home-customer-map section-container" aria-labelledby="customer-map-title">
            <h2 className="section-title" id="customer-map-title">
                {es ? 'Clientes y socios regionales' : 'Customers and regional partners'}
            </h2>
            <div className="home-map-canvas" onKeyDown={event => {
                if (event.key === 'Escape' && active) {
                    document.getElementById('home-map-marker-' + activeId)?.focus();
                    setActiveId(null);
                }
            }}>
                <div className="home-map-plot">
                <svg viewBox={world.viewBox} aria-hidden="true" onClick={() => setActiveId(null)}>
                    <g className="home-map-land">
                        {world.dots.map(([x, y]) => <circle key={x + ':' + y} cx={x} cy={y} r={world.radius} />)}
                    </g>
                </svg>
                {markers.map(({ person, x, y }, index) => (
                    <button key={person.id} id={'home-map-marker-' + person.id} type="button"
                        className={'home-map-marker' + (person.record_type === 'customer' ? ' home-map-marker-customer' : '')}
                        style={{ left: `${x / world.width * 100}%`, top: `${y / world.height * 100}%`, '--map-pin-delay': `-${index * 0.35}s` }}
                        aria-label={person.name + ', ' + names.of(person.code)}
                        aria-expanded={activeId === person.id}
                        aria-controls={activeId === person.id ? 'home-map-info' : undefined}
                        onClick={() => setActiveId(current => current === person.id ? null : person.id)} />
                ))}
                </div>
                {active && <div id="home-map-info" className="home-map-info" style={{
                    '--map-info-x': `${active.x / world.width * 100}%`,
                    '--map-info-y': `${active.y / world.height * 100}%`,
                }}>
                    <div className="home-map-info-header">
                        <CountryFlagSVG code={active.person.code} width={30} height={21} />
                        <strong>{names.of(active.person.code)}</strong>
                        <button className="home-map-close" type="button" aria-label={es ? 'Cerrar' : 'Close'} onClick={() => {
                            document.getElementById('home-map-marker-' + activeId)?.focus();
                            setActiveId(null);
                        }}>×</button>
                    </div>
                    <div className="home-map-partner">
                        <strong>{active.person.name}</strong>
                        {active.person.region && <p>{active.person.region}</p>}
                        {(active.person.description || entry) && <p>{active.person.description || entry.body?.[lang]?.[0]}</p>}
                        {active.person.phone && (
                            <p className="home-map-phone">
                                <span>{es ? 'Teléfono' : 'Phone'}</span>
                                <bdi>{active.person.phone}</bdi>
                            </p>
                        )}
                        {active.person.languages && <small>{active.person.languages}</small>}
                        {entry && <p><Link to={(es ? '/es' : '') + '/feedback#' + entry.id}>
                            {es ? 'Leer el caso' : 'Read the case study'}
                        </Link></p>}
                    </div>
                </div>}
            </div>
            <ul>
                {markers.map(({ person }) => (
                    <li key={person.id} className={person.record_type === 'customer' ? 'home-map-customer' : undefined}>
                        {person.name} · {names.of(person.code)}
                    </li>
                ))}
            </ul>
        </section>
    );
}
