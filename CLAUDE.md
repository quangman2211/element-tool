# Claude Workspace

## Project Information
- **Name**: Claude Project Workspace
- **Created**: 2025-08-02
- **Purpose**: Development workspace for Claude projects

## Common Commands
```bash
# Development
npm run dev
npm run build
npm test

# Git
git status
git add .
git commit -m "message"
```

## Chrome Extension Development Workflow

### CEX Agent Workflow (MANDATORY)
When user calls CEX, ALWAYS execute this exact sequence:

#### **Single Orchestration Phase (CEX-Led)**
1. **CEX (Chrome Extension Orchestrator)** - Primary Controller:
   - Analyze prompt and requirements completely
   - Create TODO.md with agent assignments
   - Determine which agents handle what tasks
   - Call CEPlan ONLY for complex architecture decisions
   - Overall coordination and delegation to all agents

2. **CEPlan (Chrome Extension Planner)** - Technical Specialist (Called by CEX):
   - Design detailed technical architecture when requested by CEX
   - Provide implementation roadmaps for complex features only
   - Security and permission analysis
   - Risk assessment for technical decisions

#### **Execution Phase (CEX Delegates)**
3. **CEUI (Chrome Extension UI Builder)** - Thực hiện theo CEX assignment:
   - Execute UI/UX tasks assigned by CEX
   - Popup, options page, styling fixes
   - Follow TODO.md checklist items

4. **CEBack (Chrome Extension Backend)** - Thực hiện theo CEX assignment:
   - Execute backend tasks assigned by CEX
   - Manifest, background workers, content scripts
   - Follow TODO.md checklist items

5. **CETest (Chrome Extension Tester)** - Thực hiện theo CEX assignment:
   - Execute testing tasks assigned by CEX
   - Debug and validation based on CEX plan
   - Follow TODO.md checklist items

### Enhanced Planning Rules (CEX-Led)
1. **Analyze**: CEX analyzes problem completely and creates TODO.md with agent assignments
2. **Architecture**: CEX calls CEPlan ONLY if complex architecture needed
3. **Plan**: CEX creates plan with checkboxes and clear agent responsibilities
4. **Verify**: CEX contacts user for plan verification before execution
5. **Execute**: CEX delegates to agents, agents work through assigned todos
6. **Track**: CEX monitors progress and marks todos completed
7. **Evaluate**: CEX adds evaluation summary to TODO.md

### NEW: When CEX Should Call CEPlan
- **Complex Architecture**: Multi-component extensions with intricate data flow
- **Security Concerns**: Permission analysis or security-sensitive features  
- **Performance Issues**: Large-scale extensions with optimization needs
- **Integration Challenges**: Complex API integrations or third-party services
- **NOT for simple fixes**: Bug fixes, UI updates, basic feature additions

### MANDATORY Requirements for ALL Chrome Extension Work

#### **1. TODO.md Creation (ALWAYS REQUIRED)**
- **EVERY Chrome Extension project MUST have a TODO.md file**
- Create TODO.md in project root if it doesn't exist
- Format: Checkbox list with agent assignments
- Example:
```markdown
# Chrome Extension TODO

## Phase 1: Analysis
- [ ] CEX: Analyze current issue and requirements
- [ ] CEPlan: Create detailed implementation plan

## Phase 2: Implementation  
- [ ] CEUI: Fix popup closing issue
- [ ] CEBack: Update background script
- [ ] CETest: Create test cases

## Phase 3: Validation
- [ ] CETest: Run comprehensive tests
- [ ] CEX: Final review and summary
```

#### **2. Agent Assignment (ALWAYS REQUIRED)**
- **EVERY task MUST be assigned to specific agent BY CEX**
- Use these exact agent codes:
  - **CEX**: Primary orchestrator, analysis, delegation, progress tracking
  - **CEPlan**: Technical architecture specialist (only when called by CEX)
  - **CEUI**: UI/UX work (popup, options, styling)
  - **CEBack**: Backend work (manifest, background, content scripts)
  - **CETest**: Testing and validation
- **CEX assigns ALL tasks** - no direct agent-to-agent delegation
- **NO generic tasks** - everything must specify which agent

### SIMPLICITY PRINCIPLES
- Minimal code impact per change
- Incremental improvements only
- Everything aims for simplicity
- Avoid large or complex modifications

**CRITICAL**: CEX is the single orchestrator who calls CEPlan only when needed for complex architecture, then delegates all implementation to CEBack/CEUI/CETest.

### Agent Hierarchy (NEW)
```
User Request
    ↓
   CEX (Primary Orchestrator)
    ├── CEPlan (Only for complex architecture)
    ├── CEUI (UI/UX implementation)
    ├── CEBack (Backend implementation)  
    └── CETest (Testing and validation)
```

**No more CEX ↔ CEPlan confusion - CEX is always in control!**

## Notes
- This is a new Claude workspace
- Add your project-specific commands and documentation here