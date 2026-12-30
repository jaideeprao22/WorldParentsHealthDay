import { icon } from './icons.js';

// The check and the print layouts share this single set of questions and citations.
export const questions = [
  {
    topic: 'Doctor’s visit',
    ask: 'When did you last see a doctor? Is anything worrying you?',
    advice: 'Arrange a visit if they have a concern or a check is due. In India, the national programme aims to screen everyone aged 30 and over for common long-term illnesses.',
    refs: [4],
  },
  {
    topic: 'Food and weight',
    ask: 'Are you eating well? Do your clothes feel looser?',
    advice: 'Losing weight without trying can be a sign of malnutrition. Weight loss isn’t an inevitable part of ageing. See a doctor if this happens.',
    refs: [5],
  },
  {
    topic: 'Blood pressure',
    ask: 'When did you last have your blood pressure measured?',
    advice: 'Most people with high blood pressure feel no different. A health worker needs to measure it.',
    refs: [2],
  },
  {
    topic: 'Blood sugar',
    ask: 'When was your last blood sugar test?',
    advice: 'Early signs can be mild. They include feeling thirstier, passing urine more often, blurred vision and tiredness. A blood test can find diabetes early.',
    refs: [3],
  },
  {
    topic: 'Eyes and ears',
    ask: 'Can you read a medicine label? Do you turn the TV up louder than before?',
    advice: 'The two main causes of poor sight are needing glasses and cataracts. Both can be treated. The NHS recommends an eye test every two years. About 30 in 100 people over 60 have hearing loss. See a doctor if hearing gets worse, and quickly if hearing is lost suddenly.',
    refs: [6, 7, 8, 9],
  },
  {
    topic: 'Medicines',
    ask: 'Can we make a list of everything you take?',
    advice: 'Include syrups, herbal products and supplements. Take the list to every visit. Never stop a prescribed medicine without asking the doctor.',
    refs: [10],
  },
  {
    topic: 'Falls',
    ask: 'Have you fallen or felt unsteady this year?',
    advice: 'Tell the doctor about any fall. Some medicines, poor sight and unsafe footwear can make a fall more likely. Clear away loose rugs and wires.',
    refs: [11, 12],
  },
  {
    topic: 'Mood',
    ask: 'How have you been feeling? Who do you talk to most days?',
    advice: 'About one in four older people feel lonely or cut off from others. See a doctor if a low mood lasts most of the day, every day, for more than two weeks. In India, Tele MANAS is free at any hour on 14416.',
    refs: [13, 14, 15],
  },
];

export const sources = [
  ['Dr. Jaideep Rao M. MD thesis on nutrition among older adults in rural Telangana. KNR University of Health Sciences, 2025.'],
  ['World Health Organization · Hypertension, 25 September 2025', 'https://www.who.int/news-room/fact-sheets/detail/hypertension'],
  ['World Health Organization · Diabetes, 11 November 2026', 'https://www.who.int/news-room/fact-sheets/detail/diabetes'],
  ['Ministry of Health and Family Welfare, India · Screening for long-term illnesses, 11 March 2025', 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2110390&reg=48&lang=2'],
  ['NHS · Malnutrition', 'https://www.nhs.uk/conditions/malnutrition/'],
  ['World Health Organization · Blindness and vision impairment, 10 February 2026', 'https://www.who.int/news-room/fact-sheets/detail/blindness-and-visual-impairment'],
  ['NHS · Visiting an optician', 'https://www.nhs.uk/nhs-services/opticians/visiting-an-optician/'],
  ['World Health Organization · Deafness and hearing loss', 'https://www.who.int/health-topics/hearing-loss'],
  ['NHS · Hearing loss', 'https://www.nhs.uk/conditions/hearing-loss/'],
  ['National Institute on Aging, USA · Taking medicines safely as you age', 'https://www.nia.nih.gov/health/medicines-and-medication-management/taking-medicines-safely-you-age'],
  ['World Health Organization · Falls, 21 October 2026', 'https://www.who.int/en/news-room/fact-sheets/detail/falls'],
  ['NHS · Falls', 'https://www.nhs.uk/conditions/falls/'],
  ['World Health Organization · Mental health of older adults, 20 July 2026', 'https://www.who.int/news-room/fact-sheets/detail/mental-health-of-older-adults'],
  ['NHS · Symptoms of depression in adults', 'https://www.nhs.uk/mental-health/conditions/depression-in-adults/symptoms/'],
  ['Ministry of Health and Family Welfare, India · National Tele Mental Health Programme (Tele MANAS)', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2100593'],
  ['NHS · Heart attack', 'https://www.nhs.uk/conditions/heart-attack/'],
  ['NHS · Symptoms of a stroke', 'https://www.nhs.uk/conditions/stroke/symptoms/'],
  ['NHS · Head injury and concussion', 'https://www.nhs.uk/conditions/head-injury-and-concussion/', 'Cuts and grazes', 'https://www.nhs.uk/conditions/cuts-and-grazes/'],
  ['Government of India · Emergency Response Support System, 112', 'https://112.gov.in/about'],
  ['United Nations · Global Day of Parents, 1 June', 'https://www.un.org/en/observances/parents-day'],
];

export function refs(ids) {
  return `<sup class="refs">${ids.map(id => `<a href="#source-${id}" aria-label="Source ${id}">[${id}]</a>`).join('')}</sup>`;
}

export function sourceList() {
  return `<details class="sources" id="sources">
    <summary>Sources for the questions and the day ${icon('plus')}</summary>
    <ol>${sources.map(([title, url, second, url2], i) => `<li tabindex="-1" id="source-${i + 1}">${url ? `<a href="${url}" rel="external noreferrer">${title}</a>` : title}${url2 ? ` and <a href="${url2}" rel="external noreferrer">${second}</a>` : ''}</li>`).join('')}</ol>
  </details>`;
}

export const emergencies = [
  'Chest pain that feels tight or squeezing, or spreads to the arm, neck or jaw',
  'Severe trouble breathing',
  'One side of the face drooping, a weak or numb arm, slurred speech or sudden confusion, even if it passes',
  'Fainting and failing to wake up properly, or a fit',
  'A fall if they cannot get up or may have hurt their head, neck, back or hip',
  'Bleeding that will not stop',
];

export function urgent({ citations = false, print = false } = {}) {
  const phone = n => print ? n : `<a href="tel:${n === '14416' ? '+9114416?oai_link_source=model_response_hotline' : n}">${n}</a>`;
  return `<section class="urgent">
    <h2>${icon('alert')}Go to hospital at once</h2>
    <p>Call <strong>${phone('112')} in India</strong> or your local emergency number for any of these.${citations ? refs([12, 16, 17, 18, 19]) : ''}</p>
    <ul>${emergencies.map(text => `<li>${text}</li>`).join('')}</ul>
    <p>If someone talks about ending their life, stay with them and call <strong>${phone('112')}</strong> or Tele MANAS on <strong>${phone('14416')}</strong> in India.${citations ? refs([15]) : ''}</p>
  </section>`;
}
