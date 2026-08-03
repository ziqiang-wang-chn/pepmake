import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const ARTIFACT_DIR = 'C:/Users/Qidai/.gemini/antigravity-ide/brain/42d83db7-e067-4cdb-8fff-ff8fc581adf7';
const PUBLIC_R2_DIR = path.resolve('public/r2/research');
const PUBLIC_RESEARCH_DIR = path.resolve('public/research');
const CONTENT_ARTICLES_DIR = path.resolve('content/articles');

// Ensure output directories exist
fs.mkdirSync(PUBLIC_R2_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_RESEARCH_DIR, { recursive: true });

const mappings = [
  {
    slug: 'ghk-cu-copper-peptide-skin-research',
    src: path.join(ARTIFACT_DIR, 'ghk_cu_copper_skin_1785752962922.png'),
  },
  {
    slug: 'what-is-bpc-157',
    src: path.join(ARTIFACT_DIR, 'bpc_157_vs_tb_500_1785752936643.png'),
  },
  {
    slug: 'bpc-157-vs-tb-500',
    src: path.join(ARTIFACT_DIR, 'bpc_157_vs_tb_500_1785752936643.png'),
  },
  {
    slug: 'what-are-peptides',
    src: path.resolve('public/images/hero_pepmake_lab_kit.webp'),
  },
  {
    slug: 'peptide-coa-guide',
    src: path.join(ARTIFACT_DIR, 'peptide_coa_guide_1785753035897.png'),
  },
  {
    slug: 'how-to-store-peptides',
    src: path.join(ARTIFACT_DIR, 'store_peptides_1785752988856.png'),
  },
  {
    slug: 'glp-1-research-peptides-buyers-guide',
    src: path.join(ARTIFACT_DIR, 'glp1_buyers_guide_1785752970937.png'),
  },
  {
    slug: 'nad-plus-longevity-research',
    src: path.join(ARTIFACT_DIR, 'nad_plus_longevity_1785753026282.png'),
  },
  {
    slug: 'how-to-choose-research-peptide-supplier',
    src: path.join(ARTIFACT_DIR, 'choose_supplier_1785752980329.png'),
  },
  {
    slug: 'custom-peptide-synthesis-guide',
    src: path.join(ARTIFACT_DIR, 'custom_peptide_synthesis_1785752945739.png'),
  },
  {
    slug: 'epitalon-research-peptide',
    src: path.join(ARTIFACT_DIR, 'epitalon_research_1785752954144.png'),
  },
  {
    slug: 'hplc-vs-mass-spectrometry-peptide-purity',
    src: path.join(ARTIFACT_DIR, 'hplc_vs_mass_spec_1785752998345.png'),
  },
  {
    slug: 'lab-beginner-peptide-mistakes',
    src: path.join(ARTIFACT_DIR, 'lab_beginner_mistakes_1785753006990.png'),
  },
  {
    slug: 'mots-c-research-peptide',
    src: path.join(ARTIFACT_DIR, 'motsc_research_1785753015524.png'),
  },
  {
    slug: 'peptide-skincare-ingredients-guide',
    src: path.join(ARTIFACT_DIR, 'peptide_skincare_1785753043512.png'),
  },
  {
    slug: 'peptide-supplier-red-flags',
    src: path.join(ARTIFACT_DIR, 'choose_supplier_1785752980329.png'),
  },
  {
    slug: 'retatrutide-research-peptide',
    src: path.join(ARTIFACT_DIR, 'glp1_buyers_guide_1785752970937.png'),
  },
  {
    slug: 'semaglutide-research-peptide',
    src: path.join(ARTIFACT_DIR, 'glp1_buyers_guide_1785752970937.png'),
  },
  {
    slug: 'tb-500-research-peptide',
    src: path.join(ARTIFACT_DIR, 'bpc_157_vs_tb_500_1785752936643.png'),
  },
  {
    slug: 'tirzepatide-research-peptide',
    src: path.join(ARTIFACT_DIR, 'glp1_buyers_guide_1785752970937.png'),
  },
  {
    slug: 'white-label-peptide-guide',
    src: path.resolve('public/chejian/chejian-2.webp'),
  },
];

async function processAll() {
  console.log(`Processing ${mappings.length} article covers...`);
  for (const item of mappings) {
    const outName = `${item.slug}.webp`;
    const r2Path = path.join(PUBLIC_R2_DIR, outName);
    const researchPath = path.join(PUBLIC_RESEARCH_DIR, outName);

    console.log(`Processing: ${item.slug}`);
    try {
      let pipeline = sharp(item.src);
      const buffer = await pipeline
        .resize(800, 450, { fit: 'cover' })
        .webp({ quality: 82, effort: 5 })
        .toBuffer();

      fs.writeFileSync(r2Path, buffer);
      fs.writeFileSync(researchPath, buffer);
      console.log(`  -> Saved ${outName} (${(buffer.length / 1024).toFixed(1)} KB)`);

      // Update JSON cover field
      const jsonPath = path.join(CONTENT_ARTICLES_DIR, `${item.slug}.json`);
      if (fs.existsSync(jsonPath)) {
        const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
        data.cover = `/r2/research/${outName}?v=1`;
        fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2), 'utf8');
        console.log(`  -> Updated JSON cover link in ${item.slug}.json`);
      } else {
        console.warn(`  !! JSON file missing: ${jsonPath}`);
      }
    } catch (err) {
      console.error(`Failed to process ${item.slug}:`, err);
    }
  }
  console.log('Done processing all 21 article covers!');
}

processAll();
