export type ComponentId =
  | 'motherboard'
  | 'cpu'
  | 'ram'
  | 'gpu'
  | 'ssd'
  | 'hdd'
  | 'psu'
  | 'cooling_fan'
  | 'cpu_cooler'
  | 'case';

export interface HardwareSpec {
  label: string;
  value: string;
}

export interface HardwareSubConcept {
  name: string;
  summary: string;
}

export interface HardwareComponentData {
  id: ComponentId;
  name: string;
  shortName: string;
  category: 'Processing' | 'Memory & Storage' | 'Core Platform' | 'Power & Thermal' | 'Enclosure';
  tagline: string;
  definition: string;
  mainFunction: string;
  workingPrinciple: string;
  specifications: HardwareSpec[];
  subConcepts: HardwareSubConcept[];
  advantages: string[];
  realWorldApplications: string[];
  relationships: { componentId: ComponentId; label: string; description: string }[];
  accentColor: string;
  topicId: string;
}

export interface LearningTopic {
  id: string;
  title: string;
  description: string;
  category: 'Architecture' | 'Memory & Storage' | 'Graphics & Buses' | 'Systems & Assembly';
  estimatedMinutes: number;
  relatedComponentId?: ComponentId;
}

export interface ComparisonMetric {
  feature: string;
  leftValue: string;
  rightValue: string;
}

export interface ComponentComparison {
  id: string;
  title: string;
  subtitle: string;
  leftName: string;
  rightName: string;
  summary: string;
  whenToUseLeft: string;
  whenToUseRight: string;
  metrics: ComparisonMetric[];
}

export interface DataFlowStep {
  id: string;
  nodeLabel: string;
  componentId?: ComponentId;
  role: string;
  detail: string;
}

export interface DataFlowScenario {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  conceptualNote: string;
  steps: DataFlowStep[];
}

export interface QuizQuestion {
  id: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  type: 'multiple_choice' | 'true_false' | 'component_identification';
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export const HARDWARE_COMPONENTS: HardwareComponentData[] = [
  {
    id: 'motherboard',
    name: 'Motherboard (Mainboard)',
    shortName: 'Motherboard',
    category: 'Core Platform',
    tagline: 'Central printed circuit board linking every subsystem into one platform',
    definition:
      'The motherboard is the primary multi-layer Printed Circuit Board (PCB) inside a desktop computer that electrically connects, powers, and coordinates the CPU, RAM, GPU, storage drives, and external peripherals.',
    mainFunction:
      'Routes power from the PSU and high-speed electrical data signals across copper traces, expansion slots, and chipset controllers so all hardware units operate together.',
    workingPrinciple:
      'Copper traces etched across internal PCB layers form data, address, and control buses. The CPU socket connects directly to RAM channels and the primary PCIe x16 graphics slot for minimal latency, while the motherboard chipset (PCH) manages secondary PCIe lanes, SATA ports, USB controllers, audio, networking, and the UEFI/BIOS firmware chip that initializes hardware at power-on.',
    specifications: [
      { label: 'Form Factor', value: 'ATX (305 × 244 mm)' },
      { label: 'CPU Socket', value: 'LGA 1700 / AM5 Land Grid Array' },
      { label: 'Memory Slots', value: '4 × DDR5 DIMM (Dual-Channel)' },
      { label: 'Expansion', value: 'PCIe 5.0 x16 + M.2 NVMe Slots' },
      { label: 'Power Delivery', value: '24-Pin ATX + 8-Pin EPS VRM Phases' },
    ],
    subConcepts: [
      { name: 'CPU Socket', summary: 'Precision pin array holding the processor securely and linking it to VRM power and memory lanes.' },
      { name: 'Expansion Slots (PCIe & DIMM)', summary: 'Dedicated high-bandwidth slots for graphics cards, NVMe SSDs, and system memory modules.' },
      { name: 'System Buses', summary: 'Shared electrical pathways carrying data payloads, memory addresses, and timing control signals.' },
      { name: 'Chipset (PCH)', summary: 'Traffic controller coordinating slower I/O interfaces including SATA drives, USB ports, Ethernet, and audio.' },
      { name: 'VRM & UEFI BIOS', summary: 'Voltage Regulator Modules step down 12V to precise CPU voltages; UEFI firmware runs POST during boot.' },
    ],
    advantages: [
      'Modular upgradeability for RAM, storage, and graphics cards',
      'Standardized ATX mounting holes and electrical interfaces',
      'Integrated networking, audio, and thermal fan controllers',
    ],
    realWorldApplications: [
      'Desktop workstations and engineering computers',
      'Enterprise rackmount servers with dual-socket boards',
      'Embedded industrial control computers',
    ],
    relationships: [
      { componentId: 'cpu', label: 'CPU Socket & VRM', description: 'Supplies clean stepped-down DC power and direct memory/PCIe lanes to the processor.' },
      { componentId: 'ram', label: 'DIMM Memory Channels', description: 'Connects memory modules to the CPU integrated memory controller via matched-length traces.' },
      { componentId: 'gpu', label: 'PCIe x16 Slot', description: 'Provides up to 16 high-speed serial lanes for graphics and compute data transfer.' },
      { componentId: 'psu', label: '24-Pin & 8-Pin Power', description: 'Receives regulated 12V, 5V, and 3.3V rails from the power supply unit.' },
    ],
    accentColor: '#3B82F6',
    topicId: 'topic-motherboard',
  },
  {
    id: 'cpu',
    name: 'CPU (Central Processing Unit)',
    shortName: 'CPU',
    category: 'Processing',
    tagline: 'Primary instruction processor executing program logic and system control',
    definition:
      'The Central Processing Unit (CPU) is the primary computational engine of a computer. It fetches binary instructions from memory, decodes them, executes arithmetic or logic operations, and writes back results billions of times per second.',
    mainFunction:
      'Executes operating system instructions, runs applications, performs mathematical/logical calculations, and coordinates data transfers across the computer.',
    workingPrinciple:
      'Operating on the Fetch-Decode-Execute-Writeback instruction cycle, the Control Unit retrieves instructions from L1/L2/L3 cache or RAM. The Arithmetic Logic Unit (ALU) performs integer and bitwise operations, floating-point units handle decimals, and ultra-fast Registers hold immediate operands. Modern multi-core CPUs execute multiple independent instruction streams (threads) concurrently using pipelining and branch prediction.',
    specifications: [
      { label: 'Core Count', value: '8–16 Physical Cores (16–32 Threads)' },
      { label: 'Clock Speed', value: '3.4 GHz Base / 5.2 GHz Boost' },
      { label: 'Cache Hierarchy', value: 'L1 (KB) · L2 (MB) · L3 (32 MB Shared)' },
      { label: 'Instruction Set', value: 'x86-64 / ARM64 Architecture' },
      { label: 'Thermal Envelope', value: '65W – 125W TDP' },
    ],
    subConcepts: [
      { name: 'ALU (Arithmetic Logic Unit)', summary: 'Digital circuit performing addition, subtraction, comparisons, and bitwise AND/OR/XOR logic.' },
      { name: 'Control Unit (CU)', summary: 'Directs instruction flow, decodes opcodes, and orchestrates timing signals across CPU subsystems.' },
      { name: 'Registers', summary: 'Tiny, ultra-fast storage cells inside each core holding active operands, addresses, and the Program Counter.' },
      { name: 'Cache Memory (L1 / L2 / L3)', summary: 'On-die SRAM buffers that store frequently used data close to cores to hide main RAM latency.' },
      { name: 'Clock Speed', summary: 'Oscillator frequency (in GHz) dictating how many timing cycles occur per second.' },
      { name: 'Cores & Threads', summary: 'Physical execution engines (cores) and concurrent hardware instruction queues (threads) for multitasking.' },
    ],
    advantages: [
      'Low-latency sequential instruction execution and complex branching',
      'General-purpose programmability for any software workload',
      'Multi-level on-chip cache dramatically minimizes memory bottlenecks',
    ],
    realWorldApplications: [
      'Running operating systems, web browsers, compilers, and databases',
      'Software engineering builds and real-time audio/logic processing',
      'Coordinating GPU, network, and disk I/O workloads',
    ],
    relationships: [
      { componentId: 'ram', label: 'Memory Bus', description: 'Loads active program code and working datasets from RAM into L1/L2/L3 cache.' },
      { componentId: 'cpu_cooler', label: 'Thermal Interface', description: 'Transfers concentrated silicon heat through the Integrated Heat Spreader (IHS) to the cooler.' },
      { componentId: 'motherboard', label: 'Socket & Chipset', description: 'Sits in the motherboard socket to communicate with PCIe devices and storage.' },
    ],
    accentColor: '#06B6D4',
    topicId: 'topic-cpu',
  },
  {
    id: 'ram',
    name: 'RAM (Random Access Memory)',
    shortName: 'RAM',
    category: 'Memory & Storage',
    tagline: 'High-speed volatile working memory for active programs and data',
    definition:
      'Random Access Memory (RAM) is volatile, high-speed semiconductor memory that temporarily holds the operating system, running applications, and active datasets so the CPU can read or write any address in nearly constant time.',
    mainFunction:
      'Serves as the fast working workspace between permanent storage (SSD/HDD) and the CPU caches, preventing the processor from stalling on slow disk reads.',
    workingPrinciple:
      'Dynamic RAM (DRAM) stores each bit as an electrical charge in a microscopic capacitor paired with a transistor. Because charges leak over milliseconds, a memory controller periodically refreshes every row. Dual-channel configurations allow two DIMM sticks to transfer data in parallel, doubling effective memory bandwidth. When power is turned off, all data in RAM is cleared.',
    specifications: [
      { label: 'Memory Standard', value: 'DDR5 SDRAM (Double Data Rate)' },
      { label: 'Typical Capacity', value: '16 GB – 64 GB (Dual-Channel Kit)' },
      { label: 'Transfer Rate', value: '5600 – 6400 MT/s' },
      { label: 'Volatility', value: 'Volatile (Clears on Power Loss)' },
      { label: 'Access Latency', value: '~12–15 ns First-Word Latency' },
    ],
    subConcepts: [
      { name: 'Volatile Storage', summary: 'Retains data only while powered; enables fast read/write speeds without flash wear limits.' },
      { name: 'Random Access', summary: 'Any memory cell can be accessed directly by row and column address in constant time.' },
      { name: 'Dual-Channel Bandwidth', summary: 'Installing matched pairs in designated DIMM slots widens the data bus from 64-bit to 128-bit.' },
      { name: 'DRAM Refresh Cycle', summary: 'Periodic charge replenishment inside capacitors every few milliseconds to preserve stored bits.' },
    ],
    advantages: [
      'Orders of magnitude faster than SSDs and HDDs for random access',
      'Enables smooth multitasking across dozens of open apps and tabs',
      'Easy to expand by populating additional motherboard DIMM slots',
    ],
    realWorldApplications: [
      'Holding active OS kernels, virtual machines, and IDEs in memory',
      'Buffering high-resolution video timelines and CAD models during editing',
      'In-memory database caching for high-throughput web servers',
    ],
    relationships: [
      { componentId: 'cpu', label: 'Direct Memory Controller', description: 'Feeds instructions and operands directly into CPU L3/L2/L1 caches.' },
      { componentId: 'ssd', label: 'Program Loading', description: 'Receives programs and files copied from non-volatile SSD/HDD storage at launch.' },
      { componentId: 'motherboard', label: 'DIMM Slots', description: 'Locks into motherboard memory slots with precision-length copper traces.' },
    ],
    accentColor: '#8B5CF6',
    topicId: 'topic-memory',
  },
  {
    id: 'gpu',
    name: 'GPU (Graphics Processing Unit)',
    shortName: 'GPU',
    category: 'Processing',
    tagline: 'Massively parallel processor built for 3D rendering and matrix compute',
    definition:
      'A Graphics Processing Unit (GPU) is a specialized processor containing thousands of smaller arithmetic cores optimized to execute the same mathematical operation across massive arrays of pixels, vertices, or neural-network tensors simultaneously.',
    mainFunction:
      'Renders 2D/3D graphics frames for displays and accelerates massively parallel computational workloads such as AI model inference, video encoding, and scientific simulations.',
    workingPrinciple:
      'Unlike a CPU with a few complex cores built for sequential tasks, a GPU uses Single Instruction, Multiple Threads (SIMT) architecture. It pairs thousands of shader/compute cores with wide-bus, high-bandwidth Video RAM (VRAM) mounted directly on the graphics card PCB. The CPU dispatches draw calls and geometry buffers over PCIe, and the GPU transforms vertices, shades millions of pixels in parallel, and outputs frames via DisplayPort or HDMI.',
    specifications: [
      { label: 'Parallel Cores', value: '3,000 – 10,000+ Shader / Compute Cores' },
      { label: 'Dedicated Memory', value: '8 GB – 24 GB GDDR6 / GDDR6X VRAM' },
      { label: 'Host Interface', value: 'PCI Express 4.0 / 5.0 x16' },
      { label: 'Display Outputs', value: 'DisplayPort 1.4a / 2.1 & HDMI 2.1' },
      { label: 'Cooling Design', value: 'Dual/Triple Axial Fans + Vapor Chamber' },
    ],
    subConcepts: [
      { name: 'Massively Parallel Cores', summary: 'Thousands of lightweight ALU pipelines designed for high throughput on independent data elements.' },
      { name: 'Dedicated VRAM', summary: 'Ultra-high-bandwidth graphics memory storing 3D textures, framebuffers, and AI weights.' },
      { name: 'Graphics Pipeline', summary: 'Sequential hardware stages: Vertex Processing → Rasterization → Fragment Shading → Frame Output.' },
      { name: 'GPGPU & AI Compute', summary: 'Using matrix/tensor cores for deep learning, physics simulations, and cryptography.' },
    ],
    advantages: [
      'Unmatched throughput for 3D rendering, matrix math, and AI workloads',
      'Dedicated high-bandwidth VRAM prevents starving main system RAM',
      'Hardware video encoders/decoders accelerate streaming and editing',
    ],
    realWorldApplications: [
      'Real-time 3D visualization, CAD engineering, and interactive games',
      'Training and running machine learning and neural network models',
      '4K/8K video editing, color grading, and scientific fluid simulations',
    ],
    relationships: [
      { componentId: 'motherboard', label: 'PCIe x16 Bus', description: 'Plugs into the primary PCIe x16 slot for high-speed communication with the CPU.' },
      { componentId: 'cpu', label: 'Command Dispatch', description: 'Receives scene commands, shaders, and data batches prepared by the CPU.' },
      { componentId: 'psu', label: 'Dedicated 12V Power', description: 'Draws dedicated 12V PCIe power cables directly from the Power Supply Unit.' },
    ],
    accentColor: '#6366F1',
    topicId: 'topic-gpu',
  },
  {
    id: 'ssd',
    name: 'SSD (Solid-State Drive)',
    shortName: 'SSD',
    category: 'Memory & Storage',
    tagline: 'Non-volatile NAND flash storage delivering rapid boot and load speeds',
    definition:
      'A Solid-State Drive (SSD) is a non-volatile permanent storage device that stores operating systems, software, and user files electronically inside NAND flash memory chips with zero moving mechanical parts.',
    mainFunction:
      'Provides fast, durable, silent permanent storage for booting the operating system, launching applications quickly, and reading/writing active project files.',
    workingPrinciple:
      'SSD controllers write data as trapped electrical charges inside floating-gate or charge-trap transistors organized into pages and blocks. Modern M.2 NVMe SSDs connect directly to PCIe lanes rather than legacy SATA cables, allowing thousands of parallel I/O queues and multi-gigabyte-per-second throughput. Wear-leveling algorithms distribute writes evenly across flash cells to extend drive lifespan.',
    specifications: [
      { label: 'Form Factor', value: 'M.2 2280 (Direct Motherboard Mount)' },
      { label: 'Protocol / Bus', value: 'NVMe over PCIe 4.0 x4' },
      { label: 'Sequential Speed', value: '3,500 – 7,000 MB/s Read' },
      { label: 'Volatility', value: 'Non-Volatile (Retains Data Without Power)' },
      { label: 'Moving Parts', value: 'None (Solid-State NAND Flash)' },
    ],
    subConcepts: [
      { name: 'NAND Flash Memory', summary: 'Non-volatile semiconductor cells storing 1 to 4 bits per cell (SLC, MLC, TLC, QLC).' },
      { name: 'NVMe Protocol', summary: 'Modern storage protocol designed specifically for parallel flash access over PCIe lanes.' },
      { name: 'SSD Controller & DRAM Cache', summary: 'Embedded processor managing logical-to-physical mapping, error correction, and wear leveling.' },
    ],
    advantages: [
      'Up to 30× faster sequential reads and near-instant random access vs HDDs',
      'Silent operation, low power draw, and strong shock resistance',
      'Compact M.2 stick mounts directly on the motherboard without cables',
    ],
    realWorldApplications: [
      'Primary OS boot drives in modern desktops and laptops',
      'Fast scratch disks for compilers, databases, and 4K media editing',
      'High-IOPS cloud server and enterprise storage arrays',
    ],
    relationships: [
      { componentId: 'motherboard', label: 'M.2 PCIe Slot', description: 'Installs directly into the motherboard M.2 connector linked to CPU or chipset PCIe lanes.' },
      { componentId: 'ram', label: 'OS & File Loading', description: 'Transfers saved executable programs and files into RAM when applications open.' },
      { componentId: 'hdd', label: 'Tiered Storage Pair', description: 'Often paired with an HDD: SSD handles OS/apps while HDD archives bulk media.' },
    ],
    accentColor: '#0EA5E9',
    topicId: 'topic-storage',
  },
  {
    id: 'hdd',
    name: 'HDD (Hard Disk Drive)',
    shortName: 'HDD',
    category: 'Memory & Storage',
    tagline: 'Magnetic spinning-platter storage optimized for high-capacity archiving',
    definition:
      'A Hard Disk Drive (HDD) is an electromechanical non-volatile storage device that records digital data magnetically onto rapidly spinning circular platters read by a precision actuator arm.',
    mainFunction:
      'Delivers cost-effective, high-capacity permanent storage for large archives, backups, media libraries, and datasets where cost per terabyte matters most.',
    workingPrinciple:
      'Aluminum or glass platters coated with ferromagnetic material spin at 5,400 to 7,200 RPM. A voice-coil actuator sweeps microscopic read/write heads nanometers above the platter surface to magnetize or sense microscopic tracks and sectors. Because physical head seek time and rotational latency are required, random access is slower than an SSD, but sequential archiving capacity per dollar remains very economical.',
    specifications: [
      { label: 'Form Factor', value: '3.5-inch Desktop Drive Bay' },
      { label: 'Interface', value: 'SATA III (6 Gbps)' },
      { label: 'Spindle Speed', value: '5,400 – 7,200 RPM' },
      { label: 'Sequential Speed', value: '120 – 220 MB/s' },
      { label: 'Typical Capacity', value: '2 TB – 20 TB' },
    ],
    subConcepts: [
      { name: 'Magnetic Platters', summary: 'Rigid spinning disks storing billions of magnetic bit domains in concentric tracks.' },
      { name: 'Actuator Arm & Read/Write Heads', summary: 'Precision mechanical arm moving magnetic heads across platter radii to locate sectors.' },
      { name: 'Seek Time & Rotational Latency', summary: 'Millisecond physical delays waiting for the arm to position and the target sector to rotate underneath.' },
    ],
    advantages: [
      'Lowest cost per terabyte for multi-terabyte archival storage',
      'Proven long-term cold-storage reliability for backups',
      'Easily scalable in NAS enclosures and data-center arrays',
    ],
    realWorldApplications: [
      'Full system backups, surveillance recordings, and photo/video archives',
      'Network-Attached Storage (NAS) and enterprise cold storage tiers',
      'Secondary bulk storage inside desktop workstations',
    ],
    relationships: [
      { componentId: 'motherboard', label: 'SATA Data Cable', description: 'Connects to motherboard chipset SATA ports for data transfer.' },
      { componentId: 'psu', label: 'SATA Power Connector', description: 'Draws 12V (spindle motor) and 5V (logic board) power from the PSU.' },
      { componentId: 'case', label: '3.5" Drive Cage', description: 'Mounts securely inside the damped chassis drive bay to minimize vibration.' },
    ],
    accentColor: '#64748B',
    topicId: 'topic-storage',
  },
  {
    id: 'psu',
    name: 'PSU (Power Supply Unit)',
    shortName: 'Power Supply',
    category: 'Power & Thermal',
    tagline: 'Regulated AC-to-DC converter delivering clean multi-rail power',
    definition:
      'The Power Supply Unit (PSU) converts high-voltage Alternating Current (AC) from a wall outlet into tightly regulated, low-voltage Direct Current (DC) rails required by internal computer electronics.',
    mainFunction:
      'Safely supplies stable +12V, +5V, and +3.3V DC power to the motherboard, CPU, GPU, fans, and storage drives while protecting components from surges and short circuits.',
    workingPrinciple:
      'Using a switched-mode power supply (SMPS) topology, incoming 110–240V AC is rectified, filtered, stepped down via a high-frequency transformer, and regulated into precise DC voltage rails. Built-in protection circuits (OVP, UVP, OCP, SCP) shut down power instantly if an electrical fault occurs. Efficiency ratings (80 PLUS Bronze/Gold/Platinum) indicate how little energy is wasted as heat.',
    specifications: [
      { label: 'Continuous Output', value: '650W – 1000W ATX' },
      { label: 'DC Output Rails', value: '+12V (Primary) · +5V · +3.3V' },
      { label: 'Efficiency Rating', value: '80 PLUS Gold (~90% at 50% Load)' },
      { label: 'Cabling', value: 'Fully Modular Braided Cables' },
      { label: 'Safety Protections', value: 'OVP · OCP · SCP · OTP' },
    ],
    subConcepts: [
      { name: 'AC-to-DC Conversion (SMPS)', summary: 'High-frequency switching circuits that convert mains AC into clean DC with minimal heat waste.' },
      { name: 'Voltage Rails (+12V / +5V / +3.3V)', summary: 'Primary +12V powers CPU/GPU/motors; +5V and +3.3V power USB, logic circuits, and storage electronics.' },
      { name: '80 PLUS Efficiency', summary: 'Certification measuring the ratio of usable DC power output to AC wall power drawn.' },
    ],
    advantages: [
      'Protects sensitive silicon from voltage spikes and brownouts',
      'Modular cabling improves internal airflow and cable management',
      'High-efficiency units reduce heat output and electricity cost',
    ],
    realWorldApplications: [
      'Powering desktop PCs, high-wattage GPU workstations, and servers',
      'Redundant dual-PSU power shelves in mission-critical data centers',
    ],
    relationships: [
      { componentId: 'motherboard', label: '24-Pin ATX & 8-Pin EPS', description: 'Delivers main platform power and dedicated CPU VRM 12V rails.' },
      { componentId: 'gpu', label: 'PCIe Power Rails', description: 'Feeds high-amperage +12V power directly to the graphics card.' },
      { componentId: 'case', label: 'Bottom PSU Shroud', description: 'Mounts in the lower isolated chamber drawing cool intake air from beneath the case.' },
    ],
    accentColor: '#F59E0B',
    topicId: 'topic-power-thermal',
  },
  {
    id: 'cpu_cooler',
    name: 'CPU Cooler (Tower Heatsink & Fan)',
    shortName: 'CPU Cooler',
    category: 'Power & Thermal',
    tagline: 'Heat-pipe heatsink assembly preventing CPU thermal throttling',
    definition:
      'The CPU Cooler is a dedicated thermal dissipation assembly mounted directly atop the processor to absorb concentrated silicon heat and transfer it into the surrounding airflow.',
    mainFunction:
      'Keeps the CPU operating within safe junction temperatures (typically under 85–95 °C) so the processor sustains full boost clock speeds without throttling or shutting down.',
    workingPrinciple:
      'A thin layer of thermal paste eliminates microscopic air gaps between the CPU Integrated Heat Spreader and the cooler’s copper cold plate. Sealed copper heatpipes containing a working fluid evaporate liquid at the hot base, carry vapor rapidly up into a dense stack of aluminum fins, and condense back to liquid. A PWM-controlled fan pushes cool air across the fin stack to exhaust heat toward the rear case fan.',
    specifications: [
      { label: 'Design Type', value: 'Single-Tower 4-Heatpipe Air Cooler' },
      { label: 'Cold Plate / Pipes', value: 'Direct-Touch Copper Heatpipes' },
      { label: 'Fin Array', value: 'Stamped Aluminum High-Surface Fin Stack' },
      { label: 'Fan Control', value: '4-Pin PWM (600 – 1,800 RPM)' },
      { label: 'Cooling Capacity', value: 'Up to 180W TDP' },
    ],
    subConcepts: [
      { name: 'Thermal Paste (TIM)', summary: 'Thermally conductive compound filling microscopic surface imperfections between CPU and heatsink.' },
      { name: 'Phase-Change Heatpipes', summary: 'Sealed copper tubes transferring thermal energy far faster than solid metal via evaporation/condensation.' },
      { name: 'PWM Fan Curve', summary: 'Motherboard dynamically adjusts fan RPM based on real-time CPU temperature sensors.' },
    ],
    advantages: [
      'Prevents thermal throttling and preserves long-term silicon lifespan',
      'Air tower coolers offer high reliability with zero liquid leak risk',
      'Quiet PWM operation at idle with rapid ramp-up under heavy load',
    ],
    realWorldApplications: [
      'Cooling multi-core desktop CPUs under compilation, rendering, and gaming loads',
      'High-airflow server heatsinks in enterprise compute nodes',
    ],
    relationships: [
      { componentId: 'cpu', label: 'Direct Thermal Contact', description: 'Clamps tightly over the CPU heat spreader via thermal interface compound.' },
      { componentId: 'motherboard', label: 'CPU_FAN PWM Header', description: 'Powered and speed-regulated by the motherboard temperature telemetry.' },
      { componentId: 'cooling_fan', label: 'Airflow Path', description: 'Exhausts heated air straight toward the rear chassis exhaust fan.' },
    ],
    accentColor: '#14B8A6',
    topicId: 'topic-power-thermal',
  },
  {
    id: 'cooling_fan',
    name: 'Case Cooling Fans',
    shortName: 'Cooling Fan',
    category: 'Power & Thermal',
    tagline: 'Chassis airflow system cycling cool ambient air across all hardware',
    definition:
      'Case Cooling Fans are brushless DC axial fans mounted along the front, top, and rear panels of a computer chassis to maintain continuous directional airflow over every internal component.',
    mainFunction:
      'Draws cool ambient room air into the case and expels heated air generated by the CPU cooler, GPU, VRM heatsinks, and storage drives.',
    workingPrinciple:
      'Curved impeller blades driven by an electronically commutated brushless motor create pressure differentials across the case. Typically, front fans act as intake (bringing in filtered cool air) while rear and top fans act as exhaust (removing warm rising air). Maintaining slight positive air pressure (more intake than exhaust) helps prevent unfiltered dust from entering through case seams.',
    specifications: [
      { label: 'Fan Diameter', value: '120 mm Standard Axial Frame' },
      { label: 'Airflow Rating', value: '55 – 75 CFM (Cubic Feet / Min)' },
      { label: 'Speed Control', value: '4-Pin PWM (400 – 1,500 RPM)' },
      { label: 'Bearing Type', value: 'Fluid Dynamic Bearing (FDB)' },
      { label: 'Acoustic Level', value: '18 – 26 dBA Low-Noise Profile' },
    ],
    subConcepts: [
      { name: 'Intake vs. Exhaust Flow', summary: 'Front-to-back and bottom-to-top airflow paths align with natural heat convection.' },
      { name: 'Static Pressure vs. Airflow', summary: 'High-static-pressure blades push air through mesh filters and radiators; high-airflow blades clear open chambers.' },
      { name: 'Positive Pressure', summary: 'Balanced intake over exhaust forces air through dust filters rather than unfiltered chassis gaps.' },
    ],
    advantages: [
      'Lowers ambient internal temperatures for CPU, GPU, and NVMe SSDs',
      'Extends capacitor and semiconductor lifespan by preventing heat soak',
      'Whisper-quiet acoustic profiles when regulated via PWM fan curves',
    ],
    realWorldApplications: [
      'Desktop tower thermal management and dust-filtered workstations',
      'High-static-pressure server rack cooling walls',
    ],
    relationships: [
      { componentId: 'case', label: 'Chassis Fan Mounts', description: 'Bolts directly onto front intake and rear exhaust mesh brackets.' },
      { componentId: 'cpu_cooler', label: 'Exhaust Handoff', description: 'Rear exhaust fan pulls hot air directly out from behind the CPU tower heatsink.' },
      { componentId: 'motherboard', label: 'SYS_FAN Headers', description: 'Controlled by motherboard thermal zones and fan curve settings.' },
    ],
    accentColor: '#38BDF8',
    topicId: 'topic-power-thermal',
  },
  {
    id: 'case',
    name: 'Computer Case (Mid-Tower Chassis)',
    shortName: 'Computer Case',
    category: 'Enclosure',
    tagline: 'Structural aluminum & tempered-glass enclosure providing shielding and airflow',
    definition:
      'The Computer Case (chassis) is the rigid structural enclosure that mounts, grounds, electrically shields, and physically protects all internal PC hardware while channeling cooling airflow.',
    mainFunction:
      'Provides standardized brass standoffs for motherboard mounting, dedicated compartments for the PSU and drives, EMI shielding, front I/O ports, and structured airflow pathways.',
    workingPrinciple:
      'Built from folded steel or anodized aluminum panels with a transparent tempered-glass viewing side panel, the chassis follows ATX mechanical specifications so third-party motherboards, PSUs, and PCIe cards align cleanly. Brass standoffs prevent the back of the motherboard PCB from shorting against the metal tray, while rear cable routing cutouts keep wires out of the main airflow chamber.',
    specifications: [
      { label: 'Chassis Class', value: 'ATX Mid-Tower Enclosure' },
      { label: 'Materials', value: 'Anodized Steel / Aluminum + Tempered Glass' },
      { label: 'Front I/O Panel', value: 'Power · USB-C · 2× USB-A · Audio' },
      { label: 'Motherboard Support', value: 'ATX · Micro-ATX · Mini-ITX' },
      { label: 'Dust Filtration', value: 'Removable Magnetic Front & Bottom Filters' },
    ],
    subConcepts: [
      { name: 'Motherboard Standoffs', summary: 'Threaded brass spacers elevating the motherboard PCB safely off the conductive metal tray.' },
      { name: 'Dual-Chamber Layout', summary: 'Separates the hot PSU and excess cables beneath a shroud for cleaner GPU airflow.' },
      { name: 'EMI Shielding & Grounding', summary: 'Conductive chassis frame grounded through the PSU reduces electromagnetic interference.' },
    ],
    advantages: [
      'Protects fragile circuits from physical impacts, dust, and static discharge',
      'Engineered airflow tunnels improve thermal efficiency of all components',
      'Standardized brackets simplify upgrades and component maintenance',
    ],
    realWorldApplications: [
      'Personal desktops, engineering lab rigs, and compact studio workstations',
      'Rackmount 1U–4U server chassis in enterprise data centers',
    ],
    relationships: [
      { componentId: 'motherboard', label: 'ATX Standoff Tray', description: 'Secures the motherboard via 9 grounded brass mounting standoffs.' },
      { componentId: 'cooling_fan', label: 'Mesh Intake & Exhaust', description: 'Houses front intake and rear exhaust fans for directional ventilation.' },
      { componentId: 'psu', label: 'Lower PSU Chamber', description: 'Isolates power supply heat and conceals cable harnesses.' },
    ],
    accentColor: '#94A3B8',
    topicId: 'topic-assembly',
  },
];

export const LEARNING_TOPICS: LearningTopic[] = [
  {
    id: 'topic-cpu',
    title: 'CPU Architecture & Instruction Cycle',
    description: 'Understand the ALU, Control Unit, Registers, L1–L3 Cache, clock speed, and multi-core execution.',
    category: 'Architecture',
    estimatedMinutes: 15,
    relatedComponentId: 'cpu',
  },
  {
    id: 'topic-memory',
    title: 'Primary Memory (RAM vs. ROM & Cache)',
    description: 'Explore volatile DRAM working memory, dual-channel bandwidth, memory hierarchy, and firmware ROM.',
    category: 'Memory & Storage',
    estimatedMinutes: 12,
    relatedComponentId: 'ram',
  },
  {
    id: 'topic-storage',
    title: 'Storage Technologies (NVMe SSD vs. HDD)',
    description: 'Compare solid-state NAND flash architecture against magnetic spinning-platter hard drives.',
    category: 'Memory & Storage',
    estimatedMinutes: 14,
    relatedComponentId: 'ssd',
  },
  {
    id: 'topic-motherboard',
    title: 'Motherboard, Chipsets & System Buses',
    description: 'Learn how sockets, PCIe lanes, VRM power phases, buses, and UEFI firmware unify the computer.',
    category: 'Graphics & Buses',
    estimatedMinutes: 16,
    relatedComponentId: 'motherboard',
  },
  {
    id: 'topic-gpu',
    title: 'GPU Parallel Processing & Rendering',
    description: 'Discover why GPUs use thousands of cores and dedicated VRAM for 3D graphics and AI compute.',
    category: 'Graphics & Buses',
    estimatedMinutes: 15,
    relatedComponentId: 'gpu',
  },
  {
    id: 'topic-power-thermal',
    title: 'Power Delivery & Thermal Management',
    description: 'Master AC-to-DC PSU rails, heatpipe cooling physics, PWM fan curves, and chassis airflow.',
    category: 'Systems & Assembly',
    estimatedMinutes: 12,
    relatedComponentId: 'psu',
  },
  {
    id: 'topic-dataflow',
    title: 'Inter-Component Data Flow & Boot Process',
    description: 'Trace how instructions and data move across Input, Storage, RAM, CPU, GPU, and Output devices.',
    category: 'Architecture',
    estimatedMinutes: 14,
  },
  {
    id: 'topic-assembly',
    title: 'Desktop Computer Assembly & Compatibility',
    description: 'Practice safe step-by-step PC installation, socket alignment, and hardware compatibility checks.',
    category: 'Systems & Assembly',
    estimatedMinutes: 20,
    relatedComponentId: 'case',
  },
];

export const COMPONENT_COMPARISONS: ComponentComparison[] = [
  {
    id: 'ssd-vs-hdd',
    title: 'SSD vs HDD',
    subtitle: 'Solid-State NAND Flash vs. Mechanical Magnetic Storage',
    leftName: 'SSD (Solid-State Drive)',
    rightName: 'HDD (Hard Disk Drive)',
    summary:
      'SSDs store data electronically in NAND flash chips for blazing speed and silence, while HDDs store data magnetically on spinning platters for economical high-capacity archiving.',
    whenToUseLeft:
      'Best for operating systems, applications, developer toolchains, databases, and active project files where fast boot and responsiveness matter.',
    whenToUseRight:
      'Best for multi-terabyte backups, video archives, NAS bulk storage, and cold datasets where lowest cost per gigabyte is the priority.',
    metrics: [
      { feature: 'Storage Mechanism', leftValue: 'Electronic NAND flash cells', rightValue: 'Spinning magnetic platters + actuator head' },
      { feature: 'Sequential Read Speed', leftValue: '3,500 – 7,000 MB/s (NVMe)', rightValue: '120 – 220 MB/s (SATA)' },
      { feature: 'Random Access Latency', leftValue: '~0.05 – 0.1 milliseconds', rightValue: '~8 – 15 milliseconds (seek + spin)' },
      { feature: 'Moving Parts & Noise', leftValue: 'None — completely silent', rightValue: 'Spindle motor & arm — audible hum/clicks' },
      { feature: 'Shock Resistance', leftValue: 'High (no mechanical head crash)', rightValue: 'Low (sensitive to drops while spinning)' },
      { feature: 'Cost per Terabyte', leftValue: 'Moderate to higher', rightValue: 'Very economical for 4 TB – 20 TB+' },
    ],
  },
  {
    id: 'ram-vs-rom',
    title: 'RAM vs ROM',
    subtitle: 'Volatile Working Memory vs. Non-Volatile Firmware Memory',
    leftName: 'RAM (Random Access Memory)',
    rightName: 'ROM / UEFI Flash Memory',
    summary:
      'RAM is high-speed temporary workspace for active software that clears on shutdown, whereas ROM (modern NOR Flash) permanently holds essential startup firmware like UEFI/BIOS.',
    whenToUseLeft:
      'Used continuously by the OS and applications while the computer is running to store active variables, code, and open documents.',
    whenToUseRight:
      'Used at power-on to execute Power-On Self-Test (POST), initialize hardware controllers, and hand off control to the OS bootloader.',
    metrics: [
      { feature: 'Volatility', leftValue: 'Volatile (erased when power is off)', rightValue: 'Non-volatile (retained without power)' },
      { feature: 'Read / Write Behavior', leftValue: 'Constant rapid reading and writing', rightValue: 'Primarily read-only (rare firmware flashes)' },
      { feature: 'Typical Capacity', leftValue: '8 GB – 128 GB+ on desktop PCs', rightValue: '16 MB – 64 MB SPI flash chip on motherboard' },
      { feature: 'Primary Role', leftValue: 'Running OS, apps, and active user data', rightValue: 'Bootstrapping hardware (UEFI/BIOS POST)' },
      { feature: 'Speed & Bandwidth', leftValue: 'Extremely fast (DDR5 50+ GB/s)', rightValue: 'Slower serial access (SPI bus)' },
      { feature: 'Physical Location', leftValue: 'Removable DIMM sticks in slots', rightValue: 'Soldered IC chip on the motherboard' },
    ],
  },
  {
    id: 'cpu-vs-gpu',
    title: 'CPU vs GPU',
    subtitle: 'Low-Latency Generalist vs. Massively Parallel Throughput Engine',
    leftName: 'CPU (Central Processing Unit)',
    rightName: 'GPU (Graphics Processing Unit)',
    summary:
      'CPUs feature a few powerful, complex cores engineered to finish sequential tasks with minimal latency; GPUs pack thousands of streamlined cores to compute massive parallel workloads at once.',
    whenToUseLeft:
      'Ideal for operating systems, complex branching logic, web servers, compilation, database transactions, and coordinating hardware I/O.',
    whenToUseRight:
      'Ideal for 3D rendering, ray tracing, image/video processing, matrix multiplication, physics simulations, and AI/deep learning workloads.',
    metrics: [
      { feature: 'Core Architecture', leftValue: '4 – 24 large, complex out-of-order cores', rightValue: '2,000 – 16,000+ streamlined parallel cores' },
      { feature: 'Optimization Goal', leftValue: 'Minimize latency of single sequential tasks', rightValue: 'Maximize throughput across parallel arrays' },
      { feature: 'Cache & Control Logic', leftValue: 'Large L1/L2/L3 caches & branch predictors', rightValue: 'Smaller per-core cache, massive ALU density' },
      { feature: 'Memory Architecture', leftValue: 'Large capacity system RAM (DDR5)', rightValue: 'Ultra-wide high-bandwidth VRAM (GDDR6X)' },
      { feature: 'Execution Model', leftValue: 'MIMD (independent complex threads)', rightValue: 'SIMT (same instruction on thousands of items)' },
      { feature: 'Analogy', leftValue: 'A small team of master chefs handling custom orders', rightValue: 'A huge assembly kitchen plating 1,000 identical dishes' },
    ],
  },
];

export const DATA_FLOW_SCENARIOS: DataFlowScenario[] = [
  {
    id: 'input-ram-cpu-output',
    title: 'Core Execution Cycle (Input → RAM → CPU → Output)',
    subtitle: 'How user actions become processed results on screen',
    summary:
      'Traces a complete computing cycle when you type a command or click an application action—from peripheral input through RAM and CPU execution to visible display output.',
    conceptualNote:
      'Conceptual learning model: illustrates high-level logical data movement between major subsystems rather than cycle-accurate electrical bus waveforms.',
    steps: [
      {
        id: 'step-input',
        nodeLabel: 'Input Devices',
        role: 'Capture User Signal',
        detail: 'Keyboard or mouse converts physical presses into digital USB packets sent to the motherboard chipset.',
      },
      {
        id: 'step-ram',
        nodeLabel: 'RAM (Main Memory)',
        componentId: 'ram',
        role: 'Stage Instructions & Data',
        detail: 'The active program instructions and incoming input buffer are staged in high-speed DRAM addresses.',
      },
      {
        id: 'step-cpu',
        nodeLabel: 'CPU (CU + ALU + Cache)',
        componentId: 'cpu',
        role: 'Fetch, Decode & Execute',
        detail: 'The Control Unit fetches instructions via L1/L2 cache; the ALU computes results and updates program state in RAM.',
      },
      {
        id: 'step-output',
        nodeLabel: 'Output (GPU → Display)',
        componentId: 'gpu',
        role: 'Render & Present',
        detail: 'Updated frame data moves over PCIe to the GPU, which rasterizes pixels and drives the monitor via HDMI/DisplayPort.',
      },
    ],
  },
  {
    id: 'cpu-ram-cache',
    title: 'CPU ↔ RAM & Cache Communication',
    subtitle: 'Bridging the speed gap between processor cores and main memory',
    summary:
      'Demonstrates how the CPU uses Address, Data, and Control buses alongside L1/L2/L3 cache hierarchy to avoid stalling on memory requests.',
    conceptualNote:
      'Conceptual learning model: simplifies multi-level cache coherency and DRAM burst transactions into clear educational stages.',
    steps: [
      {
        id: 'c1',
        nodeLabel: 'CPU Core & Registers',
        componentId: 'cpu',
        role: 'Request Operand Address',
        detail: 'A core needs data at a memory address and checks its ultra-fast on-die L1/L2/L3 SRAM cache first.',
      },
      {
        id: 'c2',
        nodeLabel: 'Motherboard Memory Bus',
        componentId: 'motherboard',
        role: 'Address & Control Signal',
        detail: 'On a cache miss, the integrated memory controller places the target address onto matched copper PCB traces.',
      },
      {
        id: 'c3',
        nodeLabel: 'DDR5 RAM Modules',
        componentId: 'ram',
        role: 'Locate & Burst Transfer',
        detail: 'DRAM activates the requested row/column bank and streams a 64-byte cache line back across the dual-channel data bus.',
      },
      {
        id: 'c4',
        nodeLabel: 'L1/L2 Cache Fill',
        componentId: 'cpu',
        role: 'Execute & Reuse Locally',
        detail: 'The cache stores the fetched block so subsequent nearby reads finish in ~1–4 nanoseconds instead of waiting on RAM.',
      },
    ],
  },
  {
    id: 'storage-load',
    title: 'Storage → RAM → CPU Application Launch',
    subtitle: 'Why programs load from SSD/HDD into RAM before running',
    summary:
      'Shows why permanent non-volatile drives (SSD/HDD) hand executable files over to volatile RAM rather than running directly from disk.',
    conceptualNote:
      'Conceptual learning model: highlights the storage-to-memory handoff handled by the OS kernel and DMA controllers.',
    steps: [
      {
        id: 's1',
        nodeLabel: 'NVMe SSD / SATA HDD',
        componentId: 'ssd',
        role: 'Read Stored Binary',
        detail: 'The OS requests executable files and assets stored permanently inside NAND flash blocks or magnetic sectors.',
      },
      {
        id: 's2',
        nodeLabel: 'Motherboard PCIe / SATA Bus',
        componentId: 'motherboard',
        role: 'DMA High-Speed Transfer',
        detail: 'Direct Memory Access (DMA) streams file blocks across motherboard PCIe/SATA lanes without tying up CPU cores.',
      },
      {
        id: 's3',
        nodeLabel: 'RAM Working Space',
        componentId: 'ram',
        role: 'Map Code & Heap Memory',
        detail: 'The OS allocates virtual address pages in RAM so the application can read and modify working data rapidly.',
      },
      {
        id: 's4',
        nodeLabel: 'CPU Execution',
        componentId: 'cpu',
        role: 'Start Main Thread',
        detail: 'The CPU jumps to the program entry address in RAM and begins executing instructions at gigahertz speeds.',
      },
    ],
  },
  {
    id: 'gpu-pipeline',
    title: 'CPU → PCIe → GPU Parallel Rendering',
    subtitle: 'Offloading 3D geometry and matrix calculations to the GPU',
    summary:
      'Explains how the CPU orchestrates high-level logic while the GPU executes thousands of simultaneous shader operations in VRAM.',
    conceptualNote:
      'Conceptual learning model: summarizes modern graphics APIs (WebGL/Vulkan/DirectX) into four intuitive hardware stages.',
    steps: [
      {
        id: 'g1',
        nodeLabel: 'CPU Scene Logic',
        componentId: 'cpu',
        role: 'Prepare Draw Calls',
        detail: 'The CPU calculates physics, camera angles, and object transforms, then builds a command list of draw calls.',
      },
      {
        id: 'g2',
        nodeLabel: 'PCIe x16 Slot',
        componentId: 'motherboard',
        role: 'High-Bandwidth Transfer',
        detail: '3D meshes, textures, and shader commands stream across 16 PCIe lanes on the motherboard to the graphics card.',
      },
      {
        id: 'g3',
        nodeLabel: 'GPU Cores & VRAM',
        componentId: 'gpu',
        role: 'Parallel Shading',
        detail: 'Thousands of GPU cores transform vertices and compute lighting for millions of pixels simultaneously using fast VRAM.',
      },
      {
        id: 'g4',
        nodeLabel: 'Display Output',
        role: 'Scan Out Framebuffer',
        detail: 'The completed image in the framebuffer is transmitted 60–240 times per second to the monitor.',
      },
    ],
  },
];

export const FALLBACK_QUIZ_BANK: QuizQuestion[] = [
  // CPU & Architecture
  {
    id: 'q-cpu-1',
    topic: 'CPU Architecture',
    difficulty: 'Beginner',
    type: 'multiple_choice',
    question: 'Which unit inside the CPU is directly responsible for performing addition, subtraction, and logical comparisons?',
    options: ['Arithmetic Logic Unit (ALU)', 'Power Supply Unit (PSU)', 'Southbridge Chipset', 'PCIe Controller'],
    correctAnswer: 'Arithmetic Logic Unit (ALU)',
    explanation: 'The ALU (Arithmetic Logic Unit) is the dedicated digital circuit inside each CPU core that performs integer math and bitwise/logical comparisons.',
  },
  {
    id: 'q-cpu-2',
    topic: 'CPU Architecture',
    difficulty: 'Beginner',
    type: 'true_false',
    question: 'True or False: CPU L1 cache is smaller in capacity than main RAM, but significantly faster to access.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    explanation: 'L1 cache uses ultra-fast SRAM built directly inside each CPU core, trading small capacity (kilobytes) for sub-nanosecond access speed.',
  },
  {
    id: 'q-cpu-3',
    topic: 'CPU Architecture',
    difficulty: 'Intermediate',
    type: 'multiple_choice',
    question: 'What is the primary role of the CPU Control Unit during the instruction cycle?',
    options: [
      'Fetching and decoding instructions, then coordinating timing signals',
      'Storing permanent user files when power is off',
      'Converting AC wall power into 12V DC',
      'Rasterizing 3D polygons onto the display',
    ],
    correctAnswer: 'Fetching and decoding instructions, then coordinating timing signals',
    explanation: 'The Control Unit acts like a conductor: it fetches instructions from memory, decodes opcodes, and directs registers, ALU, and buses.',
  },
  {
    id: 'q-cpu-4',
    topic: 'CPU Architecture',
    difficulty: 'Advanced',
    type: 'multiple_choice',
    question: 'Why does a CPU rely on a multi-level cache hierarchy (L1, L2, L3) instead of reading directly from DDR5 RAM for every instruction?',
    options: [
      'To hide main memory latency by exploiting temporal and spatial locality',
      'Because RAM cannot store binary machine instructions',
      'To increase power supply voltage efficiency',
      'Because RAM is non-volatile and requires wear leveling',
    ],
    correctAnswer: 'To hide main memory latency by exploiting temporal and spatial locality',
    explanation: 'Main RAM is dozens of CPU clock cycles away. Keeping recently and nearby accessed blocks in L1/L2/L3 SRAM prevents cores from stalling.',
  },
  {
    id: 'q-cpu-5',
    topic: 'CPU Architecture',
    difficulty: 'Beginner',
    type: 'component_identification',
    question: 'Component Identification: This square silicon package sits under a copper heatpipe tower cooler and uses tiny internal Registers and an ALU to execute instructions. Which component is it?',
    options: ['CPU (Central Processing Unit)', 'NVMe SSD', 'Power Supply Unit', 'Cooling Fan'],
    correctAnswer: 'CPU (Central Processing Unit)',
    explanation: 'The CPU sits in the motherboard socket beneath the CPU cooler and contains the ALU, Control Unit, Registers, and Cache.',
  },
  // RAM & Memory
  {
    id: 'q-ram-1',
    topic: 'RAM & Memory',
    difficulty: 'Beginner',
    type: 'multiple_choice',
    question: 'What happens to the data currently stored inside system RAM when a desktop computer loses power?',
    options: [
      'It is erased because RAM is volatile memory',
      'It is permanently etched into the DIMM modules',
      'It automatically moves into the CPU cooling fan',
      'It remains intact indefinitely without power',
    ],
    correctAnswer: 'It is erased because RAM is volatile memory',
    explanation: 'DRAM stores bits as tiny electrical charges in capacitors; once electrical power stops, those charges dissipate and the contents clear.',
  },
  {
    id: 'q-ram-2',
    topic: 'RAM & Memory',
    difficulty: 'Intermediate',
    type: 'multiple_choice',
    question: 'What is the main advantage of installing two matched RAM sticks in dual-channel motherboard slots instead of a single stick of the same total capacity?',
    options: [
      'Doubles available memory bandwidth by accessing both channels in parallel',
      'Converts volatile RAM into non-volatile permanent storage',
      'Eliminates the need for a CPU cooler',
      'Increases the PSU wattage rating',
    ],
    correctAnswer: 'Doubles available memory bandwidth by accessing both channels in parallel',
    explanation: 'Dual-channel mode widens the effective memory bus so the CPU memory controller can read and write across two modules simultaneously.',
  },
  {
    id: 'q-ram-3',
    topic: 'RAM & Memory',
    difficulty: 'Beginner',
    type: 'true_false',
    question: 'True or False: ROM (UEFI/BIOS flash memory) retains its startup instructions even when the computer is unplugged.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    explanation: 'Unlike volatile RAM, ROM / UEFI flash memory is non-volatile so the motherboard always knows how to run POST and boot when powered on.',
  },
  {
    id: 'q-ram-4',
    topic: 'RAM & Memory',
    difficulty: 'Advanced',
    type: 'multiple_choice',
    question: 'Why must Dynamic RAM (DRAM) undergo periodic refresh cycles every few milliseconds?',
    options: [
      'Its microscopic storage capacitors leak charge over time and must be recharged to preserve bits',
      'Its spinning magnetic platters slow down without refresh pulses',
      'To cool down the memory heatspreaders',
      'To defragment NAND flash pages',
    ],
    correctAnswer: 'Its microscopic storage capacitors leak charge over time and must be recharged to preserve bits',
    explanation: 'Each DRAM cell uses a tiny capacitor whose charge gradually leaks away; periodic refresh reads and rewrites rows to maintain data integrity.',
  },
  // Storage (SSD & HDD)
  {
    id: 'q-storage-1',
    topic: 'Storage (SSD & HDD)',
    difficulty: 'Beginner',
    type: 'multiple_choice',
    question: 'Why are NVMe SSDs much faster and quieter than traditional Hard Disk Drives (HDDs)?',
    options: [
      'SSDs use solid-state NAND flash over PCIe lanes with no moving mechanical parts',
      'SSDs spin their platters at 100,000 RPM',
      'SSDs are powered directly by the display cable',
      'SSDs store data inside the CPU registers',
    ],
    correctAnswer: 'SSDs use solid-state NAND flash over PCIe lanes with no moving mechanical parts',
    explanation: 'SSDs access NAND flash electronically without waiting for a mechanical actuator arm to seek or a platter to spin.',
  },
  {
    id: 'q-storage-2',
    topic: 'Storage (SSD & HDD)',
    difficulty: 'Intermediate',
    type: 'component_identification',
    question: 'Component Identification: This 3.5-inch drive uses spinning magnetic platters, a voice-coil actuator arm, and a SATA III interface for high-capacity archival storage. Which component is it?',
    options: ['HDD (Hard Disk Drive)', 'M.2 NVMe SSD', 'DDR5 RAM', 'Motherboard'],
    correctAnswer: 'HDD (Hard Disk Drive)',
    explanation: 'Hard Disk Drives use spinning ferromagnetic platters and mechanical read/write heads, making them economical for multi-terabyte archives.',
  },
  {
    id: 'q-storage-3',
    topic: 'Storage (SSD & HDD)',
    difficulty: 'Beginner',
    type: 'true_false',
    question: 'True or False: Both SSDs and HDDs are non-volatile storage devices that keep your files saved after shutdown.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    explanation: 'Both SSDs (NAND flash) and HDDs (magnetic platters) preserve stored operating systems and user files without continuous power.',
  },
  // GPU & Graphics
  {
    id: 'q-gpu-1',
    topic: 'GPU & Parallel Computing',
    difficulty: 'Beginner',
    type: 'multiple_choice',
    question: 'Why are GPUs better suited than CPUs for 3D rendering and deep-learning matrix calculations?',
    options: [
      'GPUs contain thousands of parallel cores designed to process massive data arrays simultaneously',
      'GPUs run at 500 GHz clock speeds on a single core',
      'GPUs replace the motherboard chipset and BIOS',
      'GPUs use mechanical platters for larger texture caches',
    ],
    correctAnswer: 'GPUs contain thousands of parallel cores designed to process massive data arrays simultaneously',
    explanation: 'GPUs trade complex single-thread control logic for thousands of parallel compute units paired with ultra-wide VRAM bandwidth.',
  },
  {
    id: 'q-gpu-2',
    topic: 'GPU & Parallel Computing',
    difficulty: 'Intermediate',
    type: 'component_identification',
    question: 'Component Identification: This long expansion card mounts into the primary PCIe x16 slot, carries dedicated GDDR6 VRAM, and features axial cooling fans. What is it?',
    options: ['GPU (Graphics Processing Unit)', 'CPU Cooler', 'Power Supply Unit', 'RAM DIMM'],
    correctAnswer: 'GPU (Graphics Processing Unit)',
    explanation: 'Discrete GPUs connect via the primary PCIe x16 slot and include dedicated high-bandwidth VRAM and multi-fan heatsinks.',
  },
  // Motherboard & Assembly
  {
    id: 'q-mobo-1',
    topic: 'Motherboard & Assembly',
    difficulty: 'Beginner',
    type: 'multiple_choice',
    question: 'What is the purpose of brass standoffs installed between a metal computer case tray and the motherboard?',
    options: [
      'To keep solder points on the back of the motherboard from short-circuiting against the metal case',
      'To increase CPU clock frequency automatically',
      'To store temporary UEFI boot files',
      'To cool the hard disk drive platters',
    ],
    correctAnswer: 'To keep solder points on the back of the motherboard from short-circuiting against the metal case',
    explanation: 'Brass standoffs elevate the motherboard PCB safely above the conductive chassis tray while grounding only designated mounting holes.',
  },
  {
    id: 'q-mobo-2',
    topic: 'Motherboard & Assembly',
    difficulty: 'Intermediate',
    type: 'multiple_choice',
    question: 'Which component converts incoming wall AC electricity into regulated +12V, +5V, and +3.3V DC rails for all PC hardware?',
    options: ['Power Supply Unit (PSU)', 'Motherboard VRM alone', 'CPU Cooler', 'M.2 SSD'],
    correctAnswer: 'Power Supply Unit (PSU)',
    explanation: 'The PSU performs AC-to-DC switched-mode power conversion and provides short-circuit/over-voltage protection across standard DC rails.',
  },
  {
    id: 'q-mobo-3',
    topic: 'Motherboard & Assembly',
    difficulty: 'Beginner',
    type: 'true_false',
    question: 'True or False: You should apply thermal paste and mount the CPU cooler before running a newly assembled PC under load.',
    options: ['True', 'False'],
    correctAnswer: 'True',
    explanation: 'Without thermal interface paste and a mounted cooler, a CPU overheats within seconds and triggers emergency thermal shutdown.',
  },
  {
    id: 'q-mobo-4',
    topic: 'Motherboard & Assembly',
    difficulty: 'Advanced',
    type: 'multiple_choice',
    question: 'During a cold boot, what is the correct high-level sequence before your desktop wallpaper appears?',
    options: [
      'PSU Power Good → UEFI/BIOS POST → Bootloader from SSD → OS Kernel loaded into RAM',
      'RAM executes apps → PSU turns on → UEFI runs POST → SSD formats itself',
      'GPU renders desktop → CPU installs itself → BIOS checks RAM',
      'HDD spins up → Cooling fan compiles OS → PCIe creates AC power',
    ],
    correctAnswer: 'PSU Power Good → UEFI/BIOS POST → Bootloader from SSD → OS Kernel loaded into RAM',
    explanation: 'First the PSU stabilizes DC rails, then UEFI runs POST to verify CPU/RAM/GPU, loads the bootloader from storage, and initializes the OS in RAM.',
  },
];

export const SUGGESTED_TUTOR_QUESTIONS: string[] = [
  'What is a CPU and what do the ALU and Control Unit do?',
  'How does RAM communicate with the CPU?',
  'What is the difference between SSD and HDD?',
  'Explain the working of a motherboard in simple terms.',
  'What happens step by step when I start my computer?',
  'Explain cache memory (L1, L2, L3) with a real-life example.',
];

export const HERO_IMAGE_URL = '/src/assets/images/hero_technova_lab_1796487819576.jpg';
export const STUDENT_AVATAR_URL = '/src/assets/images/avatar_student_profile_1796487820985.jpg';

export function getComponentById(id: string): HardwareComponentData | undefined {
  return HARDWARE_COMPONENTS.find((c) => c.id === id);
}
