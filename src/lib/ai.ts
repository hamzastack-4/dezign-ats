// AI Pipeline utilities for HireIQ (OpenAI GPT-4o integration)

import type { AIMatchResult, ParsedResumeData } from '../types/index';

const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

async function callOpenAI(
  apiKey: string,
  messages: Array<{ role: string; content: string }>,
  model: string = 'gpt-4o-mini'
): Promise<string> {
  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.3,
      max_tokens: 1000,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${error}`);
  }

  const data = await response.json() as {
    choices: Array<{ message: { content: string } }>;
  };
  return data.choices[0].message.content;
}

export async function parseResume(
  apiKey: string,
  resumeText: string
): Promise<ParsedResumeData> {
  const prompt = `You are an expert resume parser. Extract structured information from this resume text.

Resume Text:
${resumeText.substring(0, 4000)}

Extract and return a JSON object with this exact structure:
{
  "name": "Full name",
  "email": "email address",
  "phone": "phone number",
  "location": "city, state or country",
  "skills": ["skill1", "skill2", ...],
  "years_experience": <number>,
  "education": [{"degree": "...", "school": "...", "year": <number or null>}],
  "experience": [{"company": "...", "title": "...", "duration": "start-end or duration string"}],
  "summary": "brief 1-2 sentence professional summary"
}

Return only valid JSON, no explanation.`;

  try {
    const content = await callOpenAI(apiKey, [
      { role: 'system', content: 'You are an expert HR professional and resume parser. Always return valid JSON.' },
      { role: 'user', content: prompt }
    ]);
    return JSON.parse(content) as ParsedResumeData;
  } catch (e) {
    // Return a basic structure if parsing fails
    return {
      skills: [],
      years_experience: 0,
      education: [],
      experience: [],
    };
  }
}

export async function matchCandidateToJob(
  apiKey: string,
  candidateData: ParsedResumeData | string,
  jobTitle: string,
  jobDescription: string,
  jobRequirements: string
): Promise<AIMatchResult> {
  const candidateStr = typeof candidateData === 'string' 
    ? candidateData 
    : JSON.stringify(candidateData, null, 2);

  const prompt = `You are an expert technical recruiter. Evaluate this candidate's fit for the job posting.

JOB POSTING:
Title: ${jobTitle}
Description: ${jobDescription?.substring(0, 1000) || 'N/A'}
Requirements: ${jobRequirements?.substring(0, 500) || 'N/A'}

CANDIDATE PROFILE:
${candidateStr.substring(0, 2000)}

Evaluate the match and return a JSON object with this exact structure:
{
  "score": <integer 0-100>,
  "strengths": ["strength 1 (specific, concise)", "strength 2", "strength 3"],
  "gaps": ["gap 1 (specific, concise)", "gap 2"],
  "summary": "A 2-3 sentence professional assessment of this candidate's fit for the role, highlighting the most important factors."
}

Scoring guide:
- 90-100: Exceptional match, exceeds requirements
- 75-89: Strong match, meets most requirements  
- 50-74: Partial match, some gaps
- 25-49: Weak match, significant gaps
- 0-24: Poor match, major misalignment

Return only valid JSON.`;

  try {
    const content = await callOpenAI(apiKey, [
      { role: 'system', content: 'You are an expert technical recruiter. Provide accurate, fair assessments. Always return valid JSON.' },
      { role: 'user', content: prompt }
    ]);
    const result = JSON.parse(content) as AIMatchResult;
    // Ensure score is within bounds
    result.score = Math.max(0, Math.min(100, result.score));
    return result;
  } catch (e) {
    return {
      score: 0,
      strengths: ['Unable to analyze at this time'],
      gaps: ['AI analysis failed'],
      summary: 'AI analysis is being processed. Please try again shortly.'
    };
  }
}

export async function generateJobDescription(
  apiKey: string,
  title: string,
  department: string,
  requirements: string
): Promise<{ description: string; requirements: string }> {
  const prompt = `You are an expert HR professional. Generate a compelling job description.

Job Title: ${title}
Department: ${department}
Initial Requirements: ${requirements}

Return JSON with:
{
  "description": "3-4 paragraph compelling job description",
  "requirements": "bullet-point requirements list"
}`;

  try {
    const content = await callOpenAI(apiKey, [
      { role: 'system', content: 'You are an expert HR professional who writes compelling job descriptions.' },
      { role: 'user', content: prompt }
    ]);
    return JSON.parse(content) as { description: string; requirements: string };
  } catch (e) {
    return { description: '', requirements: '' };
  }
}

// Mock function for demo when no API key available
export function getMockMatchResult(candidateName: string, score: number): AIMatchResult {
  return {
    score,
    strengths: [
      'Relevant technical background for the role',
      'Demonstrated experience in similar environments',
      'Strong educational foundation'
    ],
    gaps: [
      'Some requirements need verification',
      'Portfolio review recommended'
    ],
    summary: `${candidateName} shows ${score >= 80 ? 'strong' : score >= 50 ? 'moderate' : 'limited'} alignment with this position. ${score >= 80 ? 'Highly recommended for immediate interview.' : score >= 50 ? 'Worth further evaluation with additional screening.' : 'May not meet minimum requirements.'}`
  };
}
