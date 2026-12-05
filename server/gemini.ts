import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { FALLBACK_QUIZ_BANK, HARDWARE_COMPONENTS, type QuizQuestion } from '../src/data/hardwareData';
import { selectFallbackQuizQuestions } from '../src/utils/quizLogic';

const MODEL_NAME = 'gemini-4-hydrogen';

const TUTOR_SYSTEM_INSTRUCTION = `You are TECHNOVA AI TUTOR, an encouraging and technically accurate Computer Hardware and Computer Architecture tutor for undergraduate Computer Engineering students.

Rules:
- Stay strictly focused on computer hardware, computer organization, and computer architecture.
- Explain concepts in clear, simple English using structured headings and short bullet points.
- Break complex topics into bite-sized steps and always include a practical everyday analogy or real-world example.
- Do not fabricate hardware specifications or unsupported claims. If a question asks about non-hardware topics, gently steer back to computer hardware and architecture.
- Keep responses concise (around 160 to 300 words) and scannable.`;

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildDemoTutorAnswer(question: string): string {
  const q = question.toLowerCase();

  if (q.includes('cache') || q.includes('l1') || q.includes('l2')) {
    return `### Cache Memory Explained Simply

**What is Cache Memory?**
Cache memory is a small, ultra-fast SRAM buffer built right inside the CPU chip. It stores instructions and data that the CPU is actively using so processor cores don't have to wait on slower main RAM.

**The Three Levels:**
- **L1 Cache:** Smallest (kilobytes per core) and fastest (~1 nanosecond). Checked first on every cycle.
- **L2 Cache:** Medium size (hundreds of KB to a few MB per core), slightly slower than L1.
- **L3 Cache:** Largest (tens of MB), shared across all CPU cores to coordinate data.

**Real-Life Analogy:**
Think of studying at a desk: **L1 Cache** is the notebook open in front of you, **RAM** is the stack of textbooks on your shelf, and your **SSD** is the university library across campus. Keeping active pages on your desk saves huge amounts of time.`;
  }

  if (q.includes('ssd') && q.includes('hdd')) {
    return `### SSD vs. HDD — Core Differences

**Solid-State Drive (SSD):**
- Stores bits electronically inside **NAND flash** semiconductor cells with zero moving parts.
- NVMe M.2 SSDs connect over PCIe lanes and reach **3,500–7,000 MB/s**.
- Completely silent, shock-resistant, and ideal for your operating system and software.

**Hard Disk Drive (HDD):**
- Stores bits magnetically on **spinning aluminum/glass platters** read by a mechanical actuator arm.
- Typical SATA III speeds are **120–220 MB/s** with higher seek latency.
- Very economical per terabyte—ideal for bulk backups and media archives.

**Practical Takeaway:**
Most workstations pair a fast **NVMe SSD** for the OS and active projects with an **HDD** (or NAS) for large archival backups.`;
  }

  if (q.includes('ram') && q.includes('cpu')) {
    return `### How RAM Communicates with the CPU

When you launch a program, the OS copies its executable code from your SSD into **RAM** so the CPU can reach it rapidly.

**Step-by-Step Communication:**
1. **Address Request:** The CPU's integrated memory controller puts the target memory address onto the motherboard's **Address Bus**.
2. **Control Timing:** The **Control Bus** signals whether the CPU wants to read or write data.
3. **Data Transfer:** RAM locates the row and column in its DRAM cells and streams a 64-byte cache line back over the **Data Bus** into the CPU's L3/L2/L1 cache.
4. **Execution:** The Control Unit decodes the instruction and the ALU executes it using internal Registers.

**Why Dual-Channel Matters:**
Installing two matched DDR5 sticks lets the CPU read from two memory channels simultaneously, effectively doubling memory bandwidth.`;
  }

  if (q.includes('start') || q.includes('boot') || q.includes('power on')) {
    return `### What Happens When You Start Your Computer?

Pressing the power button triggers an orderly hardware startup chain:

1. **PSU Power Good:** The Power Supply Unit converts wall AC into clean +12V, +5V, and +3.3V DC rails and signals the motherboard that power is stable.
2. **UEFI / BIOS POST:** The CPU wakes up and runs firmware from the motherboard's non-volatile ROM chip, testing the CPU, RAM, and GPU (Power-On Self-Test).
3. **Bootloader Handoff:** UEFI locates the bootable NVMe SSD or HDD and loads the OS bootloader.
4. **OS Kernel into RAM:** The operating system kernel loads from permanent storage into fast volatile **RAM**, initializes drivers, and hands graphics output to the **GPU**.`;
  }

  if (q.includes('motherboard')) {
    return `### How a Motherboard Works

The **Motherboard** is the central nervous system and power-distribution board of a desktop PC.

**Key Subsystems:**
- **CPU Socket & VRM:** Holds the processor and steps 12V PSU power down to exact low-voltage silicon power.
- **DIMM Slots & PCIe Lanes:** Precision copper PCB traces linking RAM and the GPU directly to the CPU for low latency.
- **Chipset (PCH):** Coordinates peripheral I/O including SATA drives, USB ports, Ethernet, and audio.
- **UEFI / BIOS Chip:** Non-volatile flash memory that initializes hardware whenever you power on.

**Analogy:**
If the CPU is the brain, the motherboard is the city's highway grid, power lines, and traffic intersections connecting every district together.`;
  }

  // Match any specific hardware component mentioned in the question
  for (const comp of HARDWARE_COMPONENTS) {
    if (q.includes(comp.shortName.toLowerCase()) || q.includes(comp.id.replace('_', ' '))) {
      return `### ${comp.name}

**Definition:**
${comp.definition}

**Main Function:**
${comp.mainFunction}

**How It Works:**
${comp.workingPrinciple}

**Key Takeaways:**
${comp.subConcepts.slice(0, 3).map((s) => `- **${s.name}:** ${s.summary}`).join('\n')}`;
    }
  }

  return `### Hardware Architecture Guide

That is a great computer hardware question. Here is a quick structured breakdown to help you connect the concepts:

- **Processing (CPU & GPU):** The CPU handles sequential operating-system logic using its Control Unit, ALU, Registers, and Cache; the GPU runs thousands of parallel cores for 3D graphics and matrix math.
- **Memory Hierarchy:** Data moves from permanent storage (**NVMe SSD / HDD**) into fast volatile working memory (**RAM**), then into ultra-fast **L1/L2/L3 Cache** and **Registers** inside the CPU.
- **Platform & Power:** The **Motherboard** links all buses and sockets together while the **PSU** delivers regulated DC power and **Coolers/Fans** exhaust thermal energy.

Try asking about a specific component (like *CPU*, *RAM*, *GPU*, *SSD vs HDD*, or *what happens during boot*) for a deeper step-by-step walkthrough!`;
}

export async function askTutorChat(params: {
  question: string;
  history?: Array<{ role: 'user' | 'model'; text: string }>;
  contextComponent?: string;
}): Promise<{ answer: string; mode: 'live' | 'demo'; notice?: string }> {
  const ai = createGeminiClient();
  if (!ai) {
    return {
      answer: buildDemoTutorAnswer(params.question),
      mode: 'demo',
      notice: 'Demo Mode active: Showing curated educational answer because GEMINI_API_KEY is not configured on the server.',
    };
  }

  try {
    const contextPrefix = params.contextComponent
      ? `[Student is currently inspecting hardware component: ${params.contextComponent}]\n`
      : '';

    const recentTurns = (params.history ?? []).slice(-6);
    const contents = [
      ...recentTurns.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
      {
        role: 'user',
        parts: [{ text: `${contextPrefix}${params.question}` }],
      },
    ];

    const response = await Promise.race([
      ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: TUTOR_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini tutor request timed out')), 12_000),
      ),
    ]);

    const text = response.text?.trim();
    if (!text) {
      throw new Error('Empty response from Gemini API');
    }

    return { answer: text, mode: 'live' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gemini request failed';
    console.warn('[TECHNOVA AI] Falling back to Demo Mode:', msg);
    return {
      answer: buildDemoTutorAnswer(params.question),
      mode: 'demo',
      notice: 'Demo Mode active: Live Gemini API is currently unavailable, so a prepared educational guide is shown.',
    };
  }
}

export async function explainHardwareConcept(params: {
  topic: string;
  modeType?: 'simple' | 'revision_notes' | 'wrong_answer';
  details?: string;
}): Promise<{ explanation: string; mode: 'live' | 'demo'; notice?: string }> {
  const prompt =
    params.modeType === 'revision_notes'
      ? `Generate concise B.Tech Computer Engineering revision notes (bullet points + key exam takeaway) for: ${params.topic}. ${params.details ?? ''}`
      : params.modeType === 'wrong_answer'
        ? `A student missed a computer hardware quiz question. Explain gently and clearly why the correct answer is right: ${params.topic}. Details: ${params.details ?? ''}`
        : `Explain the computer hardware concept "${params.topic}" in simple English with headings, bullet points, and a practical example. ${params.details ?? ''}`;

  const result = await askTutorChat({ question: prompt });
  return {
    explanation: result.answer,
    mode: result.mode,
    notice: result.notice,
  };
}

export async function generateAIQuiz(params: {
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  count: number;
}): Promise<{ questions: QuizQuestion[]; mode: 'live' | 'demo'; notice?: string }> {
  const safeCount = Math.max(3, Math.min(10, Math.round(params.count)));
  const ai = createGeminiClient();

  if (!ai) {
    return {
      questions: selectFallbackQuizQuestions(FALLBACK_QUIZ_BANK, params.topic, params.difficulty, safeCount),
      mode: 'demo',
      notice: 'Demo Mode active: Using curated hardware question bank because GEMINI_API_KEY is not configured.',
    };
  }

  try {
    const prompt = `Create exactly ${safeCount} educational computer hardware quiz questions for B.Tech Computer Engineering students.
Topic: ${params.topic}
Difficulty: ${params.difficulty}
Include a balanced mix of types: "multiple_choice", "true_false", and "component_identification".
Rules:
- For "true_false", options must be exactly ["True", "False"].
- For "multiple_choice" and "component_identification", provide exactly 4 distinct options.
- "correctAnswer" must match one of the strings in "options" verbatim.
- Provide a concise, clear educational explanation for every question.`;

    const response = await Promise.race([
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an accurate Computer Architecture professor generating well-structured educational quiz questions.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, description: 'multiple_choice, true_false, or component_identification' },
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['type', 'question', 'options', 'correctAnswer', 'explanation'],
            },
          },
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini quiz generation timed out')), 12_000),
      ),
    ]);

    const raw = (response.text ?? '[]').trim();
    const parsed = JSON.parse(raw) as Array<{
      type?: string;
      question?: string;
      options?: string[];
      correctAnswer?: string;
      explanation?: string;
    }>;

    const validQuestions: QuizQuestion[] = parsed
      .filter(
        (item) =>
          item &&
          typeof item.question === 'string' &&
          Array.isArray(item.options) &&
          item.options.length >= 2 &&
          typeof item.correctAnswer === 'string' &&
          item.options.includes(item.correctAnswer),
      )
      .slice(0, safeCount)
      .map((item, idx) => ({
        id: `ai-q-${Date.now()}-${idx}`,
        topic: params.topic,
        difficulty: params.difficulty,
        type:
          item.type === 'true_false' || item.type === 'component_identification'
            ? item.type
            : 'multiple_choice',
        question: item.question!.trim(),
        options: item.options!.map((o) => String(o).trim()),
        correctAnswer: item.correctAnswer!.trim(),
        explanation: item.explanation?.trim() || 'Review the component architecture notes for details.',
      }));

    if (validQuestions.length === 0) {
      throw new Error('Model returned zero valid quiz questions');
    }

    return { questions: validQuestions, mode: 'live' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Quiz generation error';
    console.warn('[TECHNOVA AI Quiz] Falling back to curated bank:', msg);
    return {
      questions: selectFallbackQuizQuestions(FALLBACK_QUIZ_BANK, params.topic, params.difficulty, safeCount),
      mode: 'demo',
      notice: 'Demo Mode active: Live AI quiz generation is unavailable; serving verified questions from the local bank.',
    };
  }
}
