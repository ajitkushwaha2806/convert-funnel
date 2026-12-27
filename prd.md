# PROJECT REQUIREMENT DOCUMENT (PRD)
# INTELLIGENT SOURCE + TEAM BASED LEAD DISTRIBUTION & AUTOMATION SYSTEM

**Project:** Existing CRM Lead Management System  
**Module:** Intelligent Lead Distribution Engine  
**Architecture:** Hybrid Source-Based + Team-Based + Employee-Based Assignment  
**Implementation:** Phased Development  
**Priority:** High  
**Deployment:** Backward-compatible integration with existing CRM

---

# 1. PROJECT OBJECTIVE

Develop a fully automated lead distribution system that eliminates the need for managers to manually assign leads to employees every day.

The system must automatically distribute incoming leads based on:

1. Lead source.
2. Team configuration.
3. Employee team membership.
4. Employee source permissions.
5. Employee availability.
6. Employee workload capacity.
7. Round-robin distribution.
8. Lead priority.
9. Working shifts.
10. Configured routing and allocation rules.

The system must support multiple lead sources, multiple teams, multiple employees and multiple allocation configurations.

The manager should configure the system once and monitor its operations through a centralized dashboard.

The existing CRM must continue supporting all existing lead management functionality.

# 2. CORE SYSTEM ARCHITECTURE

The distribution engine must follow this sequence:

INCOMING LEAD
    |
    v
SOURCE IDENTIFICATION
    |
    v
LEAD VALIDATION
    |
    v
DUPLICATE DETECTION
    |
    v
SOURCE-WISE LEAD QUEUE
    |
    v
TEAM ROUTING RULES
    |
    v
ELIGIBLE TEAM SELECTION
    |
    v
EMPLOYEE ELIGIBILITY CHECK
    |
    v
CAPACITY AND AVAILABILITY CHECK
    |
    v
ROUND-ROBIN EMPLOYEE SELECTION
    |
    v
ATOMIC LEAD ASSIGNMENT
    |
    v
EMPLOYEE NOTIFICATION
    |
    v
LEAD PROCESSING
    |
    v
CONNECTED / NOT CONNECTED
    |
    v
DISCUSSION / FOLLOW-UP / RETURN TO QUEUE
    |
    v
NEXT AUTOMATIC ASSIGNMENT

Every lead must follow the same centralized distribution engine regardless of where it enters the CRM.

# 3. SOURCE MANAGEMENT MODULE

Create a dedicated page:

/dashboard/lead-distribution/sources

## 3.1 Source creation

Admin can create, edit, enable and disable lead sources.

Example sources:

- Website
- Facebook Ads
- Google Ads
- Instagram Ads
- WhatsApp
- IndiaMART
- Justdial
- Manual Entry
- Excel Import
- Referral
- Other

Every source must have:

- Unique source ID.
- Source name.
- Source code.
- Description.
- Active/inactive status.
- Priority configuration.
- Queue configuration.
- Associated routing rules.
- Created date.
- Updated date.

Do not hardcode source names in the allocation engine.

Sources must be dynamically manageable.

## 3.2 Source-wise queue

Every source must have a logically independent queue.

Example:

| Source | Waiting | Assigned | Returned |
|---|---:|---:|---:|
| Website | 500 | 30 | 20 |
| Facebook | 350 | 20 | 15 |
| Google | 250 | 25 | 10 |
| WhatsApp | 200 | 15 | 5 |

These are illustrative numbers.

A source queue must support:

- Pending leads.
- Assigned leads.
- Returned leads.
- Priority leads.
- Failed allocation attempts.
- Queue history.
- Queue filtering.
- Queue search.
- Manual reassignment.

Pausing a source must not stop lead ingestion.

Incoming leads should continue entering their respective source queues until allocation is resumed.

# 4. TEAM MANAGEMENT MODULE

Create a dedicated page:

/dashboard/lead-distribution/teams

## 4.1 Team creation

Admin can create multiple teams.

Example:

| Team | Description |
|---|---|
| Sales Team A | General sales |
| Sales Team B | Enterprise sales |
| Telecalling Team | Initial customer calling |
| WhatsApp Team | WhatsApp enquiries |
| Priority Team | High-priority leads |
| Retention Team | Existing customers |

Team configuration:

- Team name.
- Team description.
- Team leader.
- Team members.
- Enabled sources.
- Team capacity.
- Allocation algorithm.
- Team priority.
- Working hours.
- Active/inactive status.

## 4.2 Team members

One employee may belong to multiple teams.

Example:

Rahul:
- Sales Team A.
- Priority Team.

Amit:
- Sales Team A.
- Telecalling Team.

Priya:
- Sales Team B.
- Priority Team.

Team membership does not automatically grant permission for every source.

Source access must also be configured.

## 4.3 Team capacity

Support configurable team capacity.

Example:

Sales Team A:
- Maximum active fresh leads: 30.

Sales Team B:
- Maximum active fresh leads: 20.

Telecalling Team:
- Maximum active fresh leads: 50.

Team capacity must be enforced alongside employee capacity.

A team must stop receiving fresh leads when its configured capacity is reached.

The same lead must not consume capacity twice because of multiple team membership.

# 5. SOURCE + TEAM ROUTING CONFIGURATION

Create the most important configuration page:

/dashboard/lead-distribution/routing

This page connects sources with teams.

## 5.1 Routing examples

| Lead source | Eligible team | Routing priority |
|---|---|---|
| Website | Sales Team A | 1 |
| Website | Sales Team B | 2 |
| Facebook | Telecalling Team | 1 |
| Google | Sales Team A | 1 |
| Google | Sales Team B | 2 |
| WhatsApp | WhatsApp Team | 1 |
| Instagram | Telecalling Team | 1 |

Admin must be able to create multiple routing rules for a single source.

## 5.2 Routing modes

Support these configurable routing modes:

### Mode A: Primary Team

A source goes to one designated team.

Example:

Website → Sales Team A.

### Mode B: Priority-Based Team Routing

The system tries the first eligible team.

If the team is full or unavailable, it tries the next configured team.

Example:

Google:
1. Sales Team A.
2. Sales Team B.
3. Priority Team.

### Mode C: Weighted Team Distribution

Admin can configure distribution percentages.

Example:

Website:
- Sales Team A: 60%.
- Sales Team B: 40%.

The engine must maintain a fair rolling distribution over time and handle teams that are temporarily ineligible.

### Mode D: Conditional Routing

Support future conditions based on:

- Lead location.
- Lead category.
- Business type.
- Lead priority.
- Customer type.
- Campaign.
- Product interest.

Do not implement complex conditions without auditing available lead fields first.

## 5.3 Important routing rule

A lead must be assigned to only one team at a time.

If a team is unavailable, the engine should follow the configured fallback sequence.

If no team is eligible, the lead must remain in the source Godown.

Never silently drop or permanently lock a lead.

# 6. EMPLOYEE MANAGEMENT & ELIGIBILITY

Create:

/dashboard/lead-distribution/employees

## 6.1 Availability states

Implement:

ONLINE:
Employee is available for new leads.

BUSY:
Employee is temporarily unavailable.

OFFLINE:
Employee is unavailable.

Employees must be able to change their status through their dashboard.

## 6.2 Employee configuration

Every employee must have:

- Employee ID.
- Team memberships.
- Authorized source permissions.
- Availability status.
- Default capacity.
- Individual capacity override.
- Working shift.
- Automatic distribution enabled/disabled.
- Current active workload.
- Performance metrics.

## 6.3 Source permission

An employee must satisfy all conditions:

1. Active employee account.
2. Member of the selected team.
3. Authorized for the lead source.
4. Online.
5. Automatic distribution enabled.
6. Below active capacity.
7. Within configured working hours.

If any mandatory condition fails, the employee is ineligible.

# 7. EMPLOYEE CAPACITY ENGINE

Support two levels of capacity:

A. Individual employee capacity.

B. Team-wide capacity.

Example:

| Employee | Personal capacity | Current active |
|---|---:|---:|
| Rahul | 3 | 2 |
| Amit | 2 | 2 |
| Priya | 5 | 3 |

Team capacity:

Sales Team A:
- Maximum: 10.
- Currently active: 7.

The allocation engine must check both levels before assignment.

## 7.1 Capacity definition

Fresh-lead capacity includes:

- Assigned.
- Processing.

It does not include:

- Discussion with saved details.
- Scheduled follow-up.
- Converted.
- Not Interested.
- Invalid.
- Returned.

An employee may own many discussion and follow-up records without consuming fresh-lead capacity.

## 7.2 Capacity release

Capacity is released only after:

- Not Connected is saved and the lead is returned.
- Connected details are successfully saved and the lead enters Discussion or Follow-up.
- A manager legitimately releases the assignment.

Capacity must never be released before the database transaction successfully completes.

# 8. AUTOMATIC DISTRIBUTION ENGINE

Create one centralized backend service:

lead-distribution-engine.ts

## 8.1 Allocation process

When a lead enters the system:

STEP 1:
Identify the source.

STEP 2:
Validate the lead.

STEP 3:
Run duplicate detection.

STEP 4:
Create a source queue entry.

STEP 5:
Load active routing rules.

STEP 6:
Find eligible teams.

STEP 7:
Check team capacity.

STEP 8:
Find eligible employees within the selected team.

STEP 9:
Check employee availability and capacity.

STEP 10:
Select the employee using the configured round-robin algorithm.

STEP 11:
Atomically reserve the lead.

STEP 12:
Create assignment history.

STEP 13:
Update employee and team workload.

STEP 14:
Notify the employee.

STEP 15:
Update manager dashboard.

## 8.2 Round-robin rules

Distribution must be fair across eligible employees.

Example:

Sales Team A:

- Rahul.
- Amit.
- Priya.

Allocation:

Lead 1 → Rahul.

Lead 2 → Amit.

Lead 3 → Priya.

Lead 4 → Rahul.

If Amit goes offline, skip Amit until he becomes eligible.

The round-robin cursor must be maintained per applicable routing scope.

Do not reset the distribution sequence on every page refresh or server restart.

## 8.3 Weighted allocation

If a team uses weighted allocation, maintain the configured distribution ratio.

Example:

Team A: 70%.

Team B: 30%.

Use a rolling allocation strategy that approximates the ratio while respecting availability and capacity.

The ratio is a target, not permission to overload an unavailable team.

## 8.4 Allocation failure

If no employee is eligible:

- Keep lead in its source queue.
- Record the reason.
- Do not create a false successful assignment.
- Retry when eligibility changes.
- Support scheduled recovery for missed allocation events.

# 9. EMPLOYEE WORKSPACE

Create:

/dashboard/my-leads

This is the employee's daily workspace.

## 9.1 Main dashboard

Display:

- Online/Busy/Offline.
- Active fresh-lead capacity.
- Current leads.
- Total discussion leads.
- Follow-ups due today.
- Leads processed today.

## 9.2 Lead assignment card

Display:

- Customer name.
- Contact number.
- Lead source.
- Assigned team.
- Priority.
- Assignment time.
- Customer information.
- Available calling actions.

Provide:

- Connected.
- Not Connected.

## 9.3 Connected workflow

When employee clicks Connected:

Open mandatory discussion details.

Fields:

- Customer interest.
- Discussion notes.
- Customer requirement.
- Product/service interest.
- Next action.
- Follow-up date and time, when applicable.

Validate mandatory fields.

After successful save:

- Update lead status.
- Preserve employee ownership.
- Preserve team information.
- Release fresh-lead capacity.
- Allow next fresh-lead allocation.

## 9.4 Not Connected workflow

When employee clicks Not Connected:

- Ask for call outcome.
- Save the activity.
- Release the employee capacity.
- Return lead to the original source queue.
- Make it available to another eligible employee according to retry rules.

Do not erase previous calling history.

## 9.5 Multiple active leads

If capacity is 3, employees can have up to 3 fresh leads.

Provide a visible active lead list.

The employee should be able to select a lead and process it.

Do not automatically allocate additional leads beyond configured capacity.

# 10. OFFLINE AND RECOVERY ENGINE

Create:

employee-availability-service.ts

When employee changes to Offline:

1. Update availability.
2. Stop future assignments.
3. Find unfinished assigned leads.
4. Return unfinished leads to their original source Godown.
5. Release capacity.
6. Preserve assignment history.
7. Preserve connected discussion leads.
8. Preserve follow-up ownership.
9. Update manager dashboard.

Important:

Only unfinished fresh assignments should return.

Do not return leads that have successfully entered Discussion or Follow-up.

## 10.1 Unexpected disconnection

Implement heartbeat monitoring.

If employee unexpectedly disconnects:

- Mark availability as potentially stale.
- Apply configurable grace period.
- Recheck the heartbeat.
- Recover unfinished assignments after the configured timeout.
- Record the recovery reason.

Do not depend only on browser unload events.

# 11. LEAD STATUS MANAGEMENT

Use a centralized status transition service.

Suggested statuses:

- NEW
- WAITING
- ASSIGNED
- PROCESSING
- NOT_CONNECTED
- CONNECTED
- DISCUSSION
- FOLLOW_UP
- CONVERTED
- NOT_INTERESTED
- INVALID

Create a documented transition matrix.

Reject invalid transitions at the backend.

Every transition must record:

- Previous status.
- New status.
- Employee.
- Team.
- Source.
- Timestamp.
- Reason.
- Relevant metadata.

# 12. MANAGER DASHBOARD

Create:

/dashboard/lead-distribution

## 12.1 Live statistics

Display:

- Total incoming leads.
- Pending Godown leads.
- Leads assigned today.
- Leads currently processing.
- Leads returned.
- Discussion leads.
- Follow-ups.
- Online employees.
- Busy employees.
- Offline employees.

## 12.2 Source-wise monitoring

Display:

- Source.
- Pending count.
- Assigned count.
- Eligible teams.
- Average assignment delay.
- Returned count.

## 12.3 Team-wise monitoring

Display:

- Team name.
- Team capacity.
- Current workload.
- Eligible employees.
- Online members.
- Leads received.
- Leads processed.
- Connection rate.

## 12.4 Employee-wise monitoring

Display:

- Employee name.
- Current status.
- Team memberships.
- Source permissions.
- Active capacity.
- Assigned leads.
- Connected leads.
- Returned leads.
- Follow-ups.
- Conversions.

## 12.5 Manager controls

Allow authorized managers to:

- Pause global distribution.
- Pause individual source.
- Pause individual team.
- Pause employee allocation.
- Change capacity.
- Change routing rules.
- Manually assign a lead.
- Transfer a lead.
- Reassign a lead.
- Return a lead to Godown.

Every manual override must require a reason and generate an audit entry.

# 13. DATABASE ARCHITECTURE

Before implementation, inspect existing models and reuse them wherever possible.

Suggested logical models:

LeadSource:
- id
- name
- code
- isActive

LeadTeam:
- id
- name
- description
- teamLeaderId
- isActive
- maxActiveLeads

LeadTeamMember:
- teamId
- employeeId
- isActive

EmployeeSourcePermission:
- employeeId
- sourceId
- enabled

LeadRoutingRule:
- id
- sourceId
- teamId
- priority
- weight
- mode
- isActive
- conditions

LeadQueue:
- id
- leadId
- sourceId
- status
- priority
- queuedAt
- retryCount

LeadAssignment:
- id
- leadId
- sourceId
- teamId
- employeeId
- status
- assignedAt
- releasedAt
- assignmentReason

EmployeeAvailability:
- employeeId
- status
- lastHeartbeatAt

EmployeeDistributionConfig:
- employeeId
- maxActiveLeads
- autoDistributionEnabled

LeadActivity:
- leadId
- employeeId
- teamId
- action
- previousStatus
- newStatus
- metadata
- createdAt

DistributionCursor:
- routingScopeId
- lastEmployeeId
- lastTeamId
- updatedAt

LeadFollowUp:
- leadId
- employeeId
- scheduledAt
- status

These are logical design proposals, not instructions to blindly duplicate existing schema models.

Implement appropriate unique constraints and indexes.

## Database safety

- One lead cannot have two active assignments.
- One lead cannot be in multiple active allocation queues.
- Capacity cannot be exceeded.
- Queue claims must be atomic.
- Assignment history cannot be overwritten.
- Tenant and business isolation must be enforced.
- All allocation operations must be idempotent.
- Use transactions or equivalent concurrency-safe mechanisms.

# 14. API ARCHITECTURE

Create or adapt APIs following existing CRM conventions.

Suggested endpoints:

Employee:
- GET /api/lead-distribution/my-status
- POST /api/lead-distribution/availability
- GET /api/lead-distribution/my-leads
- POST /api/lead-distribution/claim-next
- POST /api/lead-distribution/process
- POST /api/lead-distribution/connected
- POST /api/lead-distribution/not-connected
- POST /api/lead-distribution/follow-up

Admin:
- GET /api/lead-distribution/sources
- POST /api/lead-distribution/sources
- GET /api/lead-distribution/teams
- POST /api/lead-distribution/teams
- POST /api/lead-distribution/routing
- POST /api/lead-distribution/employee-access
- POST /api/lead-distribution/capacity
- GET /api/lead-distribution/analytics

Manager:
- POST /api/lead-distribution/pause
- POST /api/lead-distribution/resume
- POST /api/lead-distribution/transfer
- POST /api/lead-distribution/reassign

These are suggested API contracts. Inspect existing routes to avoid duplicate endpoints.

# 15. REAL-TIME INFRASTRUCTURE

Reuse existing CRM SSE infrastructure where available.

Events:

- EMPLOYEE_ONLINE
- EMPLOYEE_BUSY
- EMPLOYEE_OFFLINE
- LEAD_ASSIGNED
- LEAD_PROCESSING
- LEAD_CONNECTED
- LEAD_RETURNED
- LEAD_FOLLOWUP_CREATED
- CAPACITY_UPDATED
- QUEUE_UPDATED
- TEAM_UPDATED
- SOURCE_UPDATED

Handle:

- Reconnection.
- Stale connection recovery.
- Event duplication.
- Missed event recovery.
- Authorization.
- Tenant isolation.

Database state must remain the source of truth.

Real-time events should notify clients, not become the only record of important state changes.

# 16. PHASE-WISE DEVELOPMENT PLAN

## PHASE 0: EXISTING CRM AUDIT

Objective:
Understand the complete existing system before development.

Activities:

1. Inspect lead schema.
2. Inspect source fields.
3. Inspect assignment functionality.
4. Inspect employee and team structures.
5. Inspect permissions.
6. Inspect lead status logic.
7. Inspect follow-up workflow.
8. Inspect Excel imports.
9. Inspect lead creation APIs.
10. Inspect real-time functionality.
11. Inspect tenant isolation.
12. Inspect dashboard structure.

Deliverables:

- Existing architecture report.
- Current workflow diagrams.
- Model dependency report.
- Existing functionality inventory.
- Identified conflicts.
- Proposed migration plan.
- File and API impact list.

Testing:

- Verify existing lead creation.
- Verify existing assignment.
- Verify existing lead editing.
- Verify existing status transitions.
- Verify existing employee permissions.
- Record baseline results.

Exit criteria:
No implementation begins until existing lead functionality and data relationships are understood.

## PHASE 1: SOURCE AND TEAM FOUNDATION

Objective:
Build source and team configuration.

Activities:

1. Implement source management.
2. Implement team management.
3. Implement team memberships.
4. Implement source permissions.
5. Implement source-wise queue foundation.
6. Implement source-team routing configuration.
7. Implement validation.
8. Implement administrative interfaces.

Tests:

- Create multiple sources.
- Create multiple teams.
- Add and remove employees.
- Assign employees to multiple teams.
- Enable and disable source access.
- Create multiple routing rules for one source.
- Verify unauthorized source access is rejected.
- Verify tenant isolation.
- Verify disabled sources continue accepting incoming leads but do not allocate.

Exit criteria:
Source, team and routing configurations work correctly without automatic allocation yet.

## PHASE 2: QUEUE AND INGESTION ENGINE

Objective:
Ensure every lead enters the correct source queue.

Activities:

1. Integrate website lead creation.
2. Integrate advertising lead creation.
3. Integrate WhatsApp leads.
4. Integrate Excel imports.
5. Integrate manual creation.
6. Normalize source identifiers.
7. Implement duplicate detection.
8. Implement queue creation.
9. Implement priority.
10. Implement queue history.

Tests:

- Create a website lead.
- Create a Facebook lead.
- Create a WhatsApp lead.
- Import 1,000 leads through Excel.
- Verify correct source identification.
- Verify no duplicate queue entries.
- Verify invalid leads are handled safely.
- Verify paused source ingestion.
- Verify source queue counts.
- Verify existing lead data remains intact.

Exit criteria:
Every incoming lead reaches the correct Godown.

## PHASE 3: EMPLOYEE AVAILABILITY AND CAPACITY

Objective:
Create employee eligibility and workload management.

Activities:

1. Online/Busy/Offline controls.
2. Employee heartbeat.
3. Working hours.
4. Team eligibility.
5. Source eligibility.
6. Employee capacity.
7. Team capacity.
8. Individual overrides.
9. Availability recovery.
10. Eligibility calculation service.

Tests:

- Online employee becomes eligible.
- Busy employee becomes ineligible.
- Offline employee becomes ineligible.
- Unauthorized employee cannot receive a source.
- Employee from wrong team cannot receive a team-routed lead.
- Capacity 1 blocks a second assignment.
- Capacity 3 allows up to 3 assignments.
- Team capacity blocks further assignments.
- Employee coming online becomes eligible.
- Employee disconnection is detected.
- Heartbeat timeout is respected.

Exit criteria:
Eligibility and capacity are accurately calculated by the backend.

## PHASE 4: HYBRID DISTRIBUTION ENGINE

Objective:
Implement actual automatic source + team + employee allocation.

Activities:

1. Source routing.
2. Team selection.
3. Primary team routing.
4. Priority fallback.
5. Weighted routing.
6. Employee round-robin.
7. Capacity checks.
8. Atomic assignment.
9. Distribution cursor persistence.
10. Assignment history.
11. Automatic retry.
12. Allocation failure recovery.

Tests:

Scenario A:
Website → Sales Team A → Rahul.

Scenario B:
Facebook → Telecalling Team → Priya.

Scenario C:
Google → Sales Team A unavailable → Sales Team B.

Scenario D:
Employee offline → Skip employee.

Scenario E:
Team capacity full → Next eligible team.

Scenario F:
All teams unavailable → Lead remains in source Godown.

Scenario G:
Weighted allocation 70/30 → Verify rolling distribution.

Scenario H:
Two allocation workers attempt to claim the same lead → Only one succeeds.

Scenario I:
100 leads enter simultaneously → No duplicate assignment.

Scenario J:
Server restarts during allocation → Queued leads recover safely.

Exit criteria:
Complete automated distribution works across all configured source and team combinations.

## PHASE 5: EMPLOYEE WORKSPACE AND LEAD LIFECYCLE

Objective:
Allow employees to process leads without manager intervention.

Activities:

1. My Lead Desk.
2. Active lead list.
3. Capacity display.
4. Connected action.
5. Mandatory discussion form.
6. Not Connected action.
7. Return-to-Godown workflow.
8. Follow-up scheduling.
9. Ownership preservation.
10. Next lead allocation.
11. Real-time notifications.

Tests:

- Employee receives a lead.
- Employee marks Processing.
- Employee marks Not Connected.
- Lead returns to original source.
- Another eligible employee receives returned lead.
- Employee marks Connected.
- Required details are validated.
- Missing discussion details prevent completion.
- Valid details release fresh-lead capacity.
- Next lead becomes available.
- Follow-up retains employee ownership.
- Discussion lead never enters fresh queue.
- Converted lead never re-enters fresh queue.

Exit criteria:
Employees can complete their entire daily workflow through the new workspace.

## PHASE 6: OFFLINE RECOVERY AND EXCEPTION HANDLING

Objective:
Prevent leads from getting stuck.

Activities:

1. Manual offline recovery.
2. Unexpected disconnect detection.
3. Grace-period logic.
4. Automatic unfinished-lead return.
5. Duplicate recovery prevention.
6. Assignment lock recovery.
7. Retry management.
8. Stale assignment detection.
9. Failed event recovery.
10. Audit logging.

Tests:

- Employee goes offline with one active lead.
- Employee goes offline with multiple active leads.
- Employee goes offline with discussion records.
- Employee goes offline with scheduled follow-ups.
- Employee disconnects unexpectedly.
- Employee reconnects before timeout.
- Employee reconnects after recovery.
- Recovery worker runs twice.
- Two recovery workers run simultaneously.
- Failed recovery operation retries.
- No discussion history is lost.

Exit criteria:
No unfinished fresh lead remains permanently locked to an unavailable employee.

## PHASE 7: MANAGER DASHBOARD AND REPORTING

Objective:
Provide complete management visibility.

Activities:

1. Global overview.
2. Source-wise statistics.
3. Team-wise statistics.
4. Employee-wise statistics.
5. Live availability.
6. Queue monitoring.
7. Manual assignment.
8. Manual transfer.
9. Pause/resume controls.
10. Audit history.
11. Performance reports.
12. Date and source filters.

Tests:

- Verify source counts.
- Verify team counts.
- Verify employee counts.
- Verify workload calculations.
- Verify manual reassignment.
- Verify manager permissions.
- Verify audit history.
- Verify real-time updates.
- Verify reports against underlying database records.

Exit criteria:
Managers can monitor and control distribution without accessing the database directly.

## PHASE 8: FINAL INTEGRATION AND PRODUCTION READINESS

Objective:
Ensure the complete system works reliably with the existing CRM.

Activities:

1. End-to-end testing.
2. Regression testing.
3. Concurrency testing.
4. Tenant isolation testing.
5. Permission testing.
6. Load testing.
7. Failure recovery testing.
8. Database migration verification.
9. UI responsiveness.
10. Production deployment preparation.

Exit criteria:
All critical test suites pass, no unresolved critical defects remain, and rollback instructions are available.

# 17. COMPLETE TESTING STRATEGY

Testing must be conducted at five levels.

## A. Unit testing

Test individual services:

- Source identification.
- Routing selection.
- Team eligibility.
- Employee eligibility.
- Capacity calculation.
- Round-robin selection.
- Weighted selection.
- Status transitions.
- Queue insertion.
- Assignment release.

## B. Integration testing

Test complete combinations:

- Source → Team → Employee.
- Source → Multiple Teams → Fallback Employee.
- Offline Employee → Godown Recovery.
- Connected Lead → Details → Capacity Release.
- Not Connected → Queue Return → Reassignment.
- Follow-up → Ownership Preservation.

## C. Concurrency testing

Test:

- 100 simultaneous lead arrivals.
- Multiple simultaneous allocation workers.
- Multiple employees requesting leads simultaneously.
- Concurrent offline recovery.
- Simultaneous capacity changes and assignment requests.
- Simultaneous manager transfers.

Assertions:

- No duplicate active assignments.
- No capacity overflow.
- No lost leads.
- No inconsistent queue records.
- No cross-tenant assignment.

## D. Regression testing

Verify that existing CRM features continue working:

- Lead creation.
- Lead editing.
- Lead search.
- Lead filters.
- Lead import.
- Existing assignment pages.
- Existing follow-ups.
- Lead notes.
- Customer history.
- Employee permissions.
- Existing reports.
- Existing real-time updates.

## E. End-to-end testing

Simulate an actual working day:

1. Admin creates Website and Facebook sources.
2. Admin creates Sales and Telecalling teams.
3. Admin adds employees.
4. Admin enables source permissions.
5. Employees log in.
6. Employees go Online.
7. Leads arrive from both sources.
8. Engine assigns leads to the correct teams.
9. Employees process leads.
10. Connected leads enter Discussion.
11. Not Connected leads return to the correct source Godown.
12. Employees go Offline.
13. Unfinished leads recover.
14. Another employee receives the recovered leads.
15. Manager reviews performance reports.

Verify the entire sequence using database records and UI state.

# 18. SECURITY REQUIREMENTS

- Tenant isolation on every operation.
- Role-based authorization.
- Employee can access only permitted leads.
- Employee cannot modify another employee's assignment without permission.
- Manager override requires authorization.
- Validate all source and team IDs server-side.
- Prevent cross-tenant source and team relationships.
- Validate every status transition.
- Prevent duplicate claims.
- Protect APIs against unauthorized bulk operations.
- Log manual changes.
- Never expose customer data to unauthorized employees.

# 19. PERFORMANCE REQUIREMENTS

The implementation must support large lead volumes without relying on one request loop that processes every lead synchronously.

Requirements:

- Efficient database indexes.
- Paginated queues.
- Background allocation workers.
- Safe retry processing.
- Idempotent operations.
- Efficient workload calculations.
- No full-table scans on frequent allocation requests.
- Real-time updates without excessive polling.
- Queue monitoring and failure logging.

Define actual throughput and latency targets after the Phase 0 infrastructure audit and baseline performance measurements.

# 20. DEPLOYMENT STRATEGY

Do not immediately enable automatic distribution for all employees.

Recommended rollout:

1. Deploy backward-compatible schema changes.
2. Deploy source and team configuration.
3. Run allocation in simulation mode.
4. Compare simulated assignments with expected routing.
5. Enable automatic allocation for one test team.
6. Monitor assignment and recovery logs.
7. Run controlled pilot with real employees.
8. Verify capacity and queue consistency.
9. Gradually enable additional teams and sources.
10. Enable global automatic distribution after successful validation.

Provide a rollback plan.

Do not delete existing assignments during rollout.

Do not automatically migrate all existing leads into new queues without a verified migration and deduplication strategy.

# 21. REQUIRED DEVELOPER DELIVERABLES

For every phase, provide:

1. Work completed.
2. Files created.
3. Files modified.
4. Database schema changes.
5. API changes.
6. UI changes.
7. Test cases executed.
8. Actual test results.
9. Failed test details.
10. Remaining issues.
11. Regression results.
12. Rollback instructions.

Maintain a phase-wise implementation report.

Do not mark a phase complete merely because the UI has been built.

A phase is complete only when its backend, frontend, database and relevant tests have been verified.

# 22. FINAL ACCEPTANCE CHECKLIST

- [ ] Multiple lead sources supported.
- [ ] Multiple teams supported.
- [ ] One source can route to multiple teams.
- [ ] One team can handle multiple sources.
- [ ] Employees can belong to multiple teams.
- [ ] Source permissions enforced.
- [ ] Team permissions enforced.
- [ ] Source-wise Godowns working.
- [ ] Source-team routing working.
- [ ] Priority fallback working.
- [ ] Weighted routing working.
- [ ] Employee round-robin working.
- [ ] Online/Busy/Offline working.
- [ ] Individual capacity working.
- [ ] Team capacity working.
- [ ] Atomic assignment working.
- [ ] Connected details validation working.
- [ ] Not Connected return working.
- [ ] Follow-up ownership preserved.
- [ ] Offline recovery working.
- [ ] Manager override working.
- [ ] Audit history working.
- [ ] Real-time updates working.
- [ ] Concurrency tests passed.
- [ ] Tenant isolation tests passed.
- [ ] Existing CRM regression tests passed.
- [ ] Production rollout plan approved.

# FINAL INSTRUCTION TO DEVELOPMENT TEAM

Do not start coding the entire module immediately.

First complete Phase 0 and present the existing CRM architecture report.

After approval, implement one phase at a time.

Do not assume that the proposed model names, API paths or statuses already exist.

Inspect and reuse the existing CRM implementation wherever possible.

The final system must operate as one centralized, reliable Source + Team + Employee Distribution Engine.

The most important outcome is:

**A lead should automatically reach the correct source queue, the correct team and the correct available employee without requiring a manager to manually assign it.**

The system must preserve every customer interaction, prevent duplicate allocation, enforce capacity, recover unfinished assignments and provide complete visibility to managers.