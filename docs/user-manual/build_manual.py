"""Builds "Indian Infra Jobs - User Manual.docx" in the same format as the ZenSight
"Web App - User Manual": numbered Heading 1 / Heading 2 sections, "Access:" / "Use:" lines,
numbered steps, bordered field tables and centred "Figure N" captions.

Screenshots: every figure looks for  images/<figure-id>.png (or .jpg).  If the file exists it is
embedded, otherwise a labelled placeholder box is inserted.  Drop your screenshots into the
images folder using the names printed in the placeholders and run:

    python build_manual.py
"""
import os
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

HERE = os.path.dirname(os.path.abspath(__file__))
IMG_DIR = os.path.join(HERE, "images")
OUT = os.path.join(HERE, "Indian Infra Jobs - User Manual.docx")
FONT = "Times New Roman"

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Inches(8.5), Inches(11)
for side in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
    setattr(sec, side, Inches(1))


def style_font(st, size, bold=False):
    st.font.name = FONT
    st.font.size = Pt(size)
    st.font.bold = bold
    st.font.color.rgb = RGBColor(0, 0, 0)
    rpr = st.element.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts")
        rpr.append(rf)
    for a in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rf.set(qn(a), FONT)
    for a in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        if rf.get(qn(a)) is not None:
            del rf.attrib[qn(a)]


style_font(doc.styles["Normal"], 12)
style_font(doc.styles["Heading 1"], 18, True)
style_font(doc.styles["Heading 2"], 14, True)
style_font(doc.styles["Heading 3"], 12, True)
for h, before in (("Heading 1", 18), ("Heading 2", 14), ("Heading 3", 10)):
    pf = doc.styles[h].paragraph_format
    pf.space_before, pf.space_after = Pt(before), Pt(4)
    pf.keep_with_next = True
doc.styles["Normal"].paragraph_format.line_spacing = 1.3

fig_no = 0
missing = []


def run(p, text, bold=False, italic=False, size=12):
    r = p.add_run(text)
    r.bold, r.italic = bold, italic
    r.font.size = Pt(size)
    r.font.name = FONT
    return r


def H1(t):
    doc.add_heading(t, 1)


def H2(t):
    doc.add_heading(t, 2)


def H3(t):
    doc.add_heading(t, 3)


def P(t, bold=False):
    p = doc.add_paragraph()
    run(p, t, bold)
    return p


def LP(label, t):
    """Bold label followed by normal text, e.g. 'Access: All Users'."""
    p = doc.add_paragraph()
    run(p, label + " ", True)
    run(p, t)
    return p


def B(t):
    p = doc.add_paragraph(style="List Bullet")
    if ":" in t and t.index(":") < 40 and t.split(":")[0].count(" ") < 5 and not t.startswith("http"):
        a, b = t.split(":", 1)
        run(p, a + ":", True)
        run(p, b)
    else:
        run(p, t)
    p.paragraph_format.line_spacing = 1.15
    return p


def STEPS(items):
    for i, t in enumerate(items, 1):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.5)
        p.paragraph_format.first_line_indent = Inches(-0.25)
        p.paragraph_format.line_spacing = 1.15
        p.paragraph_format.space_after = Pt(2)
        run(p, f"{i}.  {t}")
    doc.add_paragraph()


def set_borders(tbl):
    tblPr = tbl._tbl.tblPr
    b = OxmlElement("w:tblBorders")
    for e in ("top", "left", "bottom", "right", "insideH", "insideV"):
        x = OxmlElement(f"w:{e}")
        x.set(qn("w:val"), "single")
        x.set(qn("w:sz"), "5")
        x.set(qn("w:space"), "0")
        x.set(qn("w:color"), "000000")
        b.append(x)
    tblPr.append(b)


def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    s = OxmlElement("w:shd")
    s.set(qn("w:val"), "clear")
    s.set(qn("w:fill"), fill)
    tcPr.append(s)


def TABLE(header, rows, widths=None):
    t = doc.add_table(rows=1, cols=len(header))
    t.alignment = WD_TABLE_ALIGNMENT.LEFT
    set_borders(t)
    for i, h in enumerate(header):
        c = t.rows[0].cells[i]
        c.text = ""
        run(c.paragraphs[0], h, True)
        shade(c, "F2F2F2")
    for r in rows:
        cells = t.add_row().cells
        for i, v in enumerate(r):
            cells[i].text = ""
            run(cells[i].paragraphs[0], v)
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Inches(w)
    # repeat header row
    trPr = t.rows[0]._tr.get_or_add_trPr()
    th = OxmlElement("w:tblHeader")
    th.set(qn("w:val"), "true")
    trPr.append(th)
    doc.add_paragraph()


def FIG(fid, caption, hint=""):
    """Embed images/<fid>.png|jpg if present, otherwise a labelled placeholder."""
    global fig_no
    fig_no += 1
    path = next((os.path.join(IMG_DIR, fid + e) for e in (".png", ".jpg", ".jpeg")
                 if os.path.exists(os.path.join(IMG_DIR, fid + e))), None)
    if path:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.keep_with_next = True
        p.add_run().add_picture(path, width=Inches(6.0))
    else:
        missing.append(f"{fid}.png  -  {caption}")
        t = doc.add_table(rows=1, cols=1)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_borders(t)
        c = t.rows[0].cells[0]
        shade(c, "F7F7F7")
        c.text = ""
        pp = c.paragraphs[0]
        pp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pp.paragraph_format.space_before = Pt(30)
        run(pp, "[ Screenshot placeholder ]", True, size=11)
        p2 = c.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run(p2, f"Save as  docs/user-manual/images/{fid}.png", size=10)
        if hint:
            p3 = c.add_paragraph()
            p3.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run(p3, hint, italic=True, size=10)
        p4 = c.add_paragraph()
        p4.paragraph_format.space_after = Pt(30)
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run(cap, f"Figure {fig_no}: {caption}", True, size=9)
    doc.add_paragraph()


def PAGEBREAK():
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


# --------------------------------------------------------------------------- cover + TOC
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(150)
run(p, "Indian Infra Jobs", True, size=32)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run(p, "Web App - User Manual", True, size=20)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run(p, "Job Seekers  |  Recruiters  |  Administrators", size=13)
PAGEBREAK()

p = doc.add_paragraph()
run(p, "Table of Contents", True, size=18)
p = doc.add_paragraph()
r = p.add_run()
for kind, txt in (("begin", None), (None, ' TOC \\o "1-2" \\h \\z \\u '), ("separate", None)):
    if kind:
        f = OxmlElement("w:fldChar")
        f.set(qn("w:fldCharType"), kind)
        r._r.append(f)
    else:
        it = OxmlElement("w:instrText")
        it.set(qn("xml:space"), "preserve")
        it.text = txt
        r._r.append(it)
run(p, "Right-click here and choose Update Field (or press F9) to build the table of contents.", italic=True, size=10)
r2 = p.add_run()
f = OxmlElement("w:fldChar")
f.set(qn("w:fldCharType"), "end")
r2._r.append(f)
# ask Word to refresh fields on open
us = OxmlElement("w:updateFields")
us.set(qn("w:val"), "true")
doc.settings.element.append(us)
PAGEBREAK()

# --------------------------------------------------------------------------- 1 Introduction
H1("1. Introduction")
P("Indian Infra Jobs is a web-based recruitment portal for the infrastructure and construction industry. "
  "Job seekers build a profile, search and apply for jobs and respond to interviews. Recruiters "
  "publish job posts, search and shortlist candidates, run interview rounds and select candidates. Administrators "
  "oversee recruiters, subscription plans and platform-wide analytics.")
H2("Role Definitions")
P("The application has three kinds of user. The role is stored on the account and decides which screens are shown after sign-in.", )
B("Job Seeker: Registers from the sign-up page. Manages a profile and CV, searches jobs, applies, attends interviews.")
B("Recruiter: Posts jobs, searches candidates, invites them to interview, moves them through interview rounds and marks them as selected. Recruiter limits depend on the active subscription plan.")
B("Admin: Has full recruiter access without plan limits, plus the Recruiters, Analytics and Subscriptions modules.")
doc.add_paragraph()
TABLE(["Module", "Job Seeker", "Recruiter", "Admin"], [
    ["Find Jobs / Applied Jobs / Profile / CV Creation", "Yes", "-", "-"],
    ["Posts, Candidates, Shortlisted, Interview, Selected, Insights", "-", "Yes", "Yes"],
    ["Subscription (view plan, request / buy)", "Plan view", "Yes", "Manage plans (Subscriptions)"],
    ["Recruiters, Analytics (platform)", "-", "-", "Yes"],
    ["Messages, Notifications, Profile", "Yes", "Yes", "Yes"],
], [3.0, 1.0, 1.0, 1.5])

# --------------------------------------------------------------------------- 2 Authentication
H1("2. Authentication & Navigation")
H2("2.1. Sign Up (Job Seekers)")
LP("Access:", "New job seekers")
P("Recruiter and admin accounts are created by the platform administrator; only job-seeker accounts are self-registered.")
LP("Use:", "")
STEPS([
    "Open the application URL. The Welcome Back page appears.",
    "Click \"Sign up\" below the Sign In button. The page changes to \"Join Us\".",
    "Fill in First Name, Last Name, Mobile Number, Email Address and Password, then click \"Create Account\".",
    "A 6-digit verification code is emailed to you. Enter it on the \"Verify Email\" screen.",
    "Click \"Verify & Create Account\". If the code has not arrived, wait for the timer and click \"Resend code\".",
    "After the account is created you are signed in and taken to your Profile.",
])
LP("Input Fields:", "")
TABLE(["Field", "Type", "Required", "Validation", "Description"], [
    ["First Name", "Text", "Yes", "Non-empty", "Your given name"],
    ["Last Name", "Text", "Yes", "Non-empty", "Your family name"],
    ["Mobile Number", "Phone", "Yes", "Valid Indian mobile number", "Used to prevent duplicate accounts"],
    ["Email Address", "Email", "Yes", "Valid e-mail, not already registered", "Receives the verification code and notifications"],
    ["Password", "Password", "Yes", "Minimum 6 characters", "Use the eye icon to show / hide it"],
], [1.2, 0.8, 0.8, 1.9, 1.8])
FIG("fig01-sign-up", "Sign Up - Create your account")

H2("2.2. Sign In")
LP("Access:", "All Users")
LP("Use:", "")
STEPS([
    "Navigate to the login page.",
    "Enter your registered Email Address and Password.",
    "Click \"Sign In\".",
])
P("After sign-in the application sends you to the right workspace: recruiters and admins open the Dashboard (/dashboard), "
  "job seekers open their Profile (/home).")
LP("Input Fields:", "")
TABLE(["Field", "Type", "Required", "Validation", "Description"], [
    ["Email Address", "Email", "Yes", "Valid e-mail format", "Your registered email address"],
    ["Password", "Password", "Yes", "Minimum 6 characters", "Your account password"],
], [1.2, 0.8, 0.8, 1.9, 1.8])
FIG("fig02-sign-in", "Sign In - Registered Email and Password")

H2("2.3. Forgot Password")
LP("Access:", "All Users")
STEPS([
    "On the Sign In page, type your registered email in the Email Address field.",
    "Click \"Forgot Password?\".",
    "A confirmation message \"Password reset email sent! Check your inbox.\" appears.",
    "Open the email and follow the link to choose a new password, then sign in again.",
])
FIG("fig03-forgot-password", "Forgot Password - reset email sent", "Type an email, click Forgot Password? and capture the confirmation.")

H2("2.4. Navigation")
P("Job seekers and recruiters use a top navigation bar. The items you see depend on your role.")
H3("Job Seeker navigation")
TABLE(["Menu item", "Opens", "Purpose"], [
    ["Profile", "/home?tab=profile", "Personal details, education, skills, resume"],
    ["Find Jobs", "/home?tab=jobs", "Search and filter open jobs"],
    ["Applied Jobs", "/home?tab=applications", "Track every application and its status"],
    ["Profile Insights", "/home?tab=recommendations", "Recommendations and profile views"],
    ["CV Creation", "/personalized-cv", "Auto-generated resume"],
    ["Messages / Notifications / Logout", "Header icons", "Conversations, alerts, sign out"],
], [1.8, 2.0, 2.7])
FIG("fig04-jobseeker-navigation", "Job Seeker top navigation", "Capture the header after signing in as a job seeker.")
H3("Recruiter / Admin navigation")
TABLE(["Menu item", "Opens", "Who sees it"], [
    ["Candidates", "Search and review job seekers", "Recruiter, Admin"],
    ["Posts", "Create and manage job posts", "Recruiter, Admin"],
    ["Interview (drop-down)", "Shortlisted, Interview, Selected", "Recruiter, Admin"],
    ["Insights", "Views for each of your posts", "Recruiter, Admin"],
    ["Recruiters", "Recruiter accounts", "Admin only"],
    ["Analytics", "Platform analytics", "Admin only"],
    ["Subscription / Subscriptions", "Your plan (recruiter) / plan management (admin)", "Recruiter, Admin"],
    ["Messages, Notifications, Profile icons", "Conversations, alerts, your profile and Log out", "Recruiter, Admin"],
], [2.2, 2.9, 1.4])
FIG("fig05-recruiter-navigation", "Recruiter / Admin navigation - Interview drop-down open")

H2("2.5. Sign Out")
LP("Access:", "All Users")
P("Job seekers: click the \"Logout\" button in the header. Recruiters and admins: click the profile icon at the top right and choose \"Log out\" at the bottom of the Profile panel.")
STEPS(["Use the control described above.", "You are returned to the Sign In page."])

# =========================================================================== PART A job seeker
H1("3. Find Jobs")
LP("Access:", "Job Seeker")
P("Find Jobs lists every open job post. You can search, narrow the list with filters, browse by company and open any post for details.")
H2("3.1. Search and Filter Jobs")
STEPS([
    "Click \"Find Jobs\" in the header.",
    "Type a job title, skill, company or city into the search box (\"Search by job title, skill, company or city\").",
    "Use the filters on the left: Job Type (Full Time, Part Time, Contract, Internship), Experience Level, Salary Range, Deadline (closing within 7 days) and Location.",
    "Use the buttons above the list: \"My job alerts\", \"Saved jobs\", \"Top companies\" and the list / grid layout switch. The count (for example \"13 posts\") shows how many jobs match.",
])
FIG("fig06-find-jobs", "Find Jobs - search, filters and job list")
H2("3.2. Browse by Company")
P("Click \"Top companies\" to see the companies that are hiring. Each company card shows its number of open jobs, the roles it is hiring for and its locations. Click \"View Posts\" to see that company's jobs, and \"Back to posts\" to return.")
FIG("fig07-companies", "Browse jobs by company")
H2("3.3. View Job Details and Apply")
STEPS([
    "Click a job card or row to open the job details.",
    "Read the Job Details (department, location, work mode, position level, experience, job type, posted date), Requirements, Job Description, Interview Rounds and Required Skills.",
    "Click \"Save\" to keep the job under Saved jobs (it then shows \"Saved\"), or \"Share\" to share it.",
    "Click \"Apply Now\" to submit your application. If you cannot apply (for example the post is closed or its application limit is reached) the reason is shown instead of the button.",
])
FIG("fig08-job-detail", "Job details with Apply Now")
H2("3.4. Job Alerts")
P("Save a search and you are notified when a matching job is posted.")
STEPS([
    "Click \"My job alerts\" on the Find Jobs page. The Job Alerts panel opens.",
    "In \"New job alert\" enter Role or keywords, City and Skills, then click \"Save Alert\".",
    "Your alerts are listed below with the number of jobs that match now. Use the switch to turn an alert on or off and the bin icon to delete it.",
])
FIG("fig09-job-alerts", "Job alerts panel")
H2("3.5. Matching Jobs")
P("The Matching Jobs page (/matching-jobs) ranks open jobs against your profile skills and experience so the best fits appear first. Keep your profile complete for accurate matches.")

H1("4. Applied Jobs")
LP("Access:", "Job Seeker")
P("Applied Jobs lists every job you have applied for together with its current status, which is updated by the recruiter.")
TABLE(["Status shown", "Meaning"], [
    ["Applied", "Your application has been received"],
    ["Shortlisted", "The recruiter has shortlisted you"],
    ["Interview Round N", "You have reached interview round N"],
    ["Selected", "You have been selected for the role"],
    ["Not Selected", "You were not taken forward in this process"],
], [2.5, 4.0])
FIG("fig10-applied-jobs", "Applied Jobs with status badges")
H2("4.1. Respond to an Interview Invitation")
STEPS([
    "Open the interview link in the invitation email or notification (/interview).",
    "Review the interview details and available slots.",
    "Choose a slot, fill in the requested details (for example current / expected salary, date of joining, notice, willingness to relocate, laptop availability) and submit.",
])
FIG("fig11-interview-response", "Interview response page")

H1("5. Profile")
LP("Access:", "Job Seeker")
P("A complete profile improves your job matches and what recruiters see when they search candidates.")
H2("5.1. Personal Details")
STEPS([
    "Click \"Profile\" in the header.",
    "Click the edit (pencil) icon on the details card (\"Edit Profile Info\").",
    "Update First Name, Last Name, Role (for example \"Frontend Developer\"), Mobile, Years of Experience and Address, then save.",
    "To change your photo use the photo control; \"Remove profile photo\" deletes it.",
])
FIG("fig13-profile", "Profile - personal details")
H2("5.2. Education, Skills, Courses, Projects, Certifications and Experience")
P("Below the details card, each section has an add button. Entries you add are shown in the profile and used for matching.")
TABLE(["Section", "What you can store"], [
    ["Education", "Institution, grade, duration, year of completion, history of arrears, gap in education, marksheet upload / preview"],
    ["Skills", "Skills used for job matching and candidate search"],
    ["Courses Completed", "Course name and provider"],
    ["Projects", "Title, your role, description and a source link (\"View Project Source\")"],
    ["Certifications", "Issued organisation, issued date and credential link (\"View Credential\")"],
    ["Experience", "Company, role and duration"],
    ["Resume Upload", "Current resume - PDF or DOCX up to 5 MB"],
], [1.8, 4.7])
FIG("fig14-profile-sections", "Profile sections - education, skills and experience")
H2("5.3. Profile Visibility")
P("Choose who can see your profile. Where \"Available with a subscription plan that includes it\" is shown, the option needs a subscription that includes it.")
FIG("fig15-profile-visibility", "Profile Visibility")
H2("5.4. Aadhaar Verification")
P("Verify your identity to earn a verified badge (also reachable at /verified-profile and /verify-details).")
STEPS([
    "Open the Aadhaar verification section and click \"Verify your Aadhaar\".",
    "Tick the consent box. Only the verification result and the last four digits are kept; the picture is not uploaded.",
    "Scan / upload your Aadhaar QR code as instructed and wait for the result.",
])
FIG("fig16-aadhaar", "Aadhaar verification")

H1("6. Profile Insights")
LP("Access:", "Job Seeker")
P("Profile Insights (Recommendations) matches open jobs to your profile. The top of the page shows your profile completeness and a suggested next step, and any profile items still missing. Below that, jobs are grouped into four tabs.")
TABLE(["Tab", "What it shows"], [
    ["Ready to apply", "Jobs whose requirements you already meet closely"],
    ["Within reach", "Jobs where one or two skills are missing; the page tells you which skill would unlock them"],
    ["Worth exploring", "Weaker matches that may still interest you"],
    ["You viewed", "Jobs you opened but did not apply to"],
], [1.8, 4.7])
P("The tab headings show how many jobs each contains. A job card shows its match (for example \"Explore - 41% match\"), how many of the required skills you have, whether your role and experience fit, the skills to learn to move up, and a \"View job\" button. A tab with no jobs says \"No jobs ... right now\" and suggests checking another tab. \"Browse all jobs\" and \"Openings\" at the top take you to the job list.")
FIG("fig17-profile-insights", "Profile Insights - overview")
H2("6.1. Ready to Apply")
P("Jobs that closely fit your skills. Apply early, while the post is fresh. When nothing fits closely yet the tab is empty, as shown below.")
FIG("fig17a-insights-ready", "Profile Insights - Ready to apply")
H2("6.2. Within Reach")
P("Jobs that are a good fit apart from a skill or two. Learning the missing skill moves them into Ready to apply. This tab is empty when no job is that close.")
FIG("fig17b-insights-reach", "Profile Insights - Within reach")
H2("6.3. Worth Exploring")
P("Jobs with a lower match that you may still want to consider.")
FIG("fig17c-insights-explore", "Profile Insights - Worth exploring")
H2("6.4. You Viewed")
P("Jobs you opened but did not apply to are kept here so you can return to them. The tab shows \"Nothing here\" until you have viewed a job.")
FIG("fig17d-insights-viewed", "Profile Insights - You viewed")

H1("7. CV Creation")
LP("Access:", "Job Seeker")
P("CV Creation generates a professional resume from your latest profile details.")
STEPS([
    "Click \"CV Creation\" in the header. The Personalized CV page opens.",
    "In Resume Data, check Section Status - each section (Education, Experience, Courses, Projects, Skills, Certifications) shows its item count. If it shows \"Incomplete Profile\", add the missing details on the Profile page first.",
    "Review the Resume Preview on the right.",
    "Click \"Download Resume\" to download the CV, or switch on \"Use In Your Profile\" to use it as your profile resume.",
])
FIG("fig18-cv-creation", "CV Creation - preview")

# =========================================================================== PART B recruiter
H1("8. Posts (Job Posts)")
LP("Access:", "Recruiter, Admin")
P("Posts is where jobs are created and managed. Recruiters see their own posts; admins see all of them.")
H2("8.1. View and Search Posts")
STEPS([
    "Click \"Posts\" under Job Posts.",
    "Use the status chips - All, Drafts, Active, Expiring soon, Paused, Expired, Closed - to filter the list.",
    "Search by title, department or location in the search box.",
])
FIG("fig21-posts-list", "Posts list with status filters")
H2("8.2. Add a Post")
STEPS([
    "Click \"Add Post\". (If your plan has no posting credit left, an upgrade dialog appears with a \"See plans\" button.)",
    "Fill in the form (fields below).",
    "Choose Publish: \"Right away\" or \"Schedule for later\".",
    "Click \"Add Post\" to publish, or \"Save as Draft\" to finish later. The form shows how many credit points the post costs (for example 20) and how many you have left.",
])
LP("Input Fields:", "")
TABLE(["Field", "Required", "Description"], [
    ["Job Title", "Yes", "For example \"Senior Frontend Developer\""],
    ["Urgency Level", "No", "Immediate, Moderate or Flexible"],
    ["Department", "No", "For example Engineering"],
    ["Type of Candidates", "Yes", "Permanent, Contract, Internship or Part Time"],
    ["Position Level", "No", "Entry, Junior, Senior or Manager"],
    ["Years of Experience", "Yes", "For example \"5+ years\""],
    ["Mode of Work", "No", "Office, Hybrid or Remote"],
    ["Location", "No", "City, State"],
    ["No. of Candidates Required", "No", "Number of openings"],
    ["Qualification Required", "No", "For example B.Tech / MCA"],
    ["Key Skills Required", "No", "Comma-separated skills used for matching"],
    ["Closing date", "No", "Pick a closing date, or leave as \"No expiry\""],
    ["Application Limit", "No", "Maximum applications; blank means no limit"],
    ["Interview Rounds", "No", "Rounds the pipeline will use; none means Shortlisted goes straight to Selected"],
    ["Detailed Job Description", "Yes", "Roles, responsibilities and requirements"],
], [2.0, 0.9, 3.6])
FIG("fig22-add-post", "Add Post form")
H2("8.3. Manage the Post Lifecycle")
P("Open the actions menu on a post (or the buttons in the post detail header) to change its state.")
P("Click the actions icon at the end of a post's row. The menu offers Edit, Duplicate, Pause (Resume for a paused post), Close post and Delete. Other state changes depend on the post's status:")
TABLE(["Current state", "Available actions"], [
    ["Draft", "Publish now"],
    ["Active", "Pause, Close post, Extend expiry (when a closing date is set)"],
    ["Paused", "Resume, Close post, Extend expiry (when a closing date is set)"],
    ["Expired / Closed", "Repost"],
], [2.0, 4.5])
FIG("fig23-post-lifecycle", "Post actions menu")
H2("8.4. Duplicate a Post")
P("Choose \"Duplicate\" from the actions menu to create a new post from an existing one, then adjust it and publish.")

H1("9. Candidates (Screenings)")
LP("Access:", "Recruiter, Admin")
P("Candidates lists job seekers and lets you search, review and invite them. The count (for example \"13 candidates\") is shown above the list, which can be switched between list and grid. How many candidates you can see and whether contact details and interview invites are available depend on your subscription plan.")
H2("9.1. Keyword Search")
P("Type into the search box (\"Search by skill, role, company or college\") or click one of the Popular skills (React, Java, Autodesk Revit and so on). Commas separate keywords (autocad, project management); quotation marks keep a phrase together (\"spring boot\"). Matching words are highlighted in the results.")
FIG("fig24-candidates-search", "Candidates - keyword search results")
H2("9.2. Filters")
P("Use the panel on the left to narrow the list by Role, Experience, Location and Skills; each option shows how many candidates it matches, and \"View all\" expands a long list. The table shows Name, Role, Experience, Location, Skills and a View link.")
FIG("fig25-candidates-filters", "Candidate filters")
H2("9.3. Candidate Detail")
P("Click a candidate's name (or View). The detail card shows role, experience, email, phone, location, Skills, Courses Completed, Experience and Projects, with a Resume button and an Interview Invite button. Contact details and resume need a paid plan. Use the cross to close the card.")
FIG("fig26-candidate-detail", "Candidate detail")
H2("9.4. Send Interview Invite")
STEPS([
    "Open a candidate from the Candidates list and click \"Interview Invite\" (requires a paid plan).",
    "Fill in the invite details and send. The candidate receives an email and a notification and moves to Shortlisted.",
    "To invite several candidates, select them and use the bulk invite action to send the same invite to everyone.",
])
FIG("fig27-interview-invite", "Interview invite")

H1("10. Interview Stages")
LP("Access:", "Recruiter, Admin")
H2("10.1. Shortlisted")
P("Shortlisted lists your posts as cards, each with the number of shortlisted candidates. Click a card to see its candidates in a table (Candidate, Email, Phone, Experience, Action); the bin icon in Action removes a candidate. Use the cross to close the list and Search to find a post.")
FIG("fig28-shortlisted", "Shortlisted candidates")
H2("10.2. Interview")
P("Interview shows the posts that have candidates in the interview rounds. Use the Interview / Applied switch and the Search box to filter. When no candidate has reached the interview pipeline the page shows \"No interview posts\".")
FIG("fig29-interviews", "Interview rounds")
H2("10.3. Selected")
P("Selected lists posts as cards with the number of selected candidates. Click a card to see the selected candidates (Candidate, Email, Phone, Experience, Action).")
FIG("fig30-selected", "Selected candidates")

H1("11. Insights")
LP("Access:", "Recruiter, Admin")
P("Insights shows one card per job post with its department, location, posted date, key skills and how many views the post has received (for example \"1 view\"). Use Search to find a post.")
FIG("fig31-insights", "Insights")

H1("12. Subscription (Recruiter)")
LP("Access:", "Recruiter")
P("The Subscription page shows your active plan (for example Pro - Active) with its valid-until date, the number of job posts added, credit points used out of the total and points left. Without an active plan a recruiter has no credit points and cannot add posts.")
H2("12.1. View Plan and Credit Points")
B("Active plan: name, valid-until date, Includes list and a Usage line (cost in points of Search, View, Download and Post).")
B("Credit points usage: the button at the top right lists Points used, Points left, what they were used for, how many times and Recent activity.")
B("Payment history: the button at the top right lists your online payments.")
FIG("fig32-subscription", "Subscription - active plan and credits")
H2("12.2. Buy or Request a Plan")
STEPS([
    "Open Subscription and review the available plans.",
    "Click \"View available plans\". Each plan card shows its post limit, price, validity and what it includes; your current plan is marked \"Active plan\".",
    "Click \"Subscribe - ₹<price>\". Paid plans open an online payment (Razorpay) and activate as soon as payment is verified. Plans priced at zero are sent to the administrator as a request (\"Request pending\"). Use \"Back\" to return.",
    "You receive a notification when the plan is activated, approved or rejected.",
])
FIG("fig33-plans", "Available plans")

H1("13. Profile, Company Verification and Notifications")
LP("Access:", "Recruiter, Admin")
H2("13.1. Profile")
P("Click the profile icon at the top right to open the Profile panel. It shows First name, Last name, Mobile number, Email address, Department and Company verification status. Use the pencil icon to edit your details (the email address cannot be changed), the camera icon to change your photo, \"Change password\" to set a new password and \"Log out\" to sign out.")
FIG("fig34-recruiter-profile", "Recruiter profile")
H2("13.2. Company Verification")
STEPS([
    "Open your Profile panel and click the shield icon (or \"Company verification\"). The \"Verify your company\" window opens.",
    "Enter Company name, Company website and Company email (use an address on the company's domain), click \"Send verification code\" and enter the 6-digit code sent to that email.",
    "Choose the ID type (for example GSTIN), enter the GST number and click \"Send for review\". Status is shown as Not verified, Under review, Verified or Declined.",
])
FIG("fig35-company-verification", "Company verification")
H2("13.3. Notifications and Messages")
P("The bell icon opens the Notifications panel, newest first, for example Interview Confirmed, Subscription Activated, New message and New Application. Each item shows its type and time; use the three-dot menu on an item to manage it. The speech-bubble icon opens Messages, where job seekers or the admin write to you.")
FIG("fig36-notifications", "Notifications")

# =========================================================================== PART C admin
H1("14. Recruiters (Admin)")
LP("Access:", "Admin only")
P("Recruiters lists every recruiter with Company, Contact (email and phone), Posts and a View button for their posts. Use Search to find a recruiter.")
H2("14.1. Add a Recruiter")
STEPS([
    "Click \"Add Recruiter\" on the Recruiters page. The \"Add New Member\" form opens.",
    "Enter First Name, Last Name, Email Address, Mobile Number, Company Name and Hiring For (Role).",
    "Click \"Add Member\" (or \"Cancel\" to close the form).",
])
FIG("fig37-recruiters", "Recruiters list")
FIG("fig38-add-recruiter", "Add New Member form")

H1("15. Analytics (Admin)")
LP("Access:", "Admin only")
P("Analytics shows Job Seekers, Recruiters, Job Posts and New Signups (30d) at the top, then Accounts by Role, Signups (Last 6 Months) and Top Recruiters by Posts. The Recruiters and Job Seekers tables below list name, company or location, posts and Joined date; use their Search boxes to filter and the eye icon to see a person's activities.")
FIG("fig39-admin-analytics", "Admin analytics")

H1("16. Subscriptions (Admin)")
LP("Access:", "Admin only")
H2("16.1. Manage Plans")
STEPS([
    "Click \"Subscriptions\" in the header. The Subscription Plans page shows one card per plan.",
    "Click \"Add plan\" to create a plan, or the pencil / bin icons on a card to edit or delete it.",
    "Enter Level, Name, Description, Price (INR; 0 = free), Validity, Credit points, Points per action (Search, View, Download, Add post) and any extra features (one per line).",
    "Save. Changes to a plan do not alter plans already bought.",
])
FIG("fig40-admin-plans", "Subscription plans")
FIG("fig42-admin-add-plan", "Add Recruiter Plan form")
H2("16.2. Requests and Recruiters")
P("The header of Subscriptions has Requests, Payments and Recruiters buttons. Requests (\"Recruiter Subscription Requests\") lists plan requests with Recruiter, Plan, Status and a delete icon, filtered by All / Pending / Resolved. Payments lists online payments. Recruiters lists each recruiter's plan and validity. Approved or paid plans activate immediately.")
FIG("fig41-admin-requests", "Recruiter subscription requests")
FIG("fig43-admin-recruiter-plans", "Recruiters and their plans")

# --------------------------------------------------------------------------- appendix
H1("17. Troubleshooting")
TABLE(["Problem", "What to do"], [
    ["Verification code not received", "Wait for the timer, click Resend code, check the spam folder and confirm the email and mobile are correct."],
    ["Cannot add a post", "Your plan has no credit points left or has expired. Open Subscription and buy / request a plan."],
    ["Candidate contact details are hidden", "Contact details and interview invites require a paid plan."],
    ["Cannot apply for a job", "The post may be closed, expired or at its application limit; the reason is shown on the post."],
    ["Forgot password", "Use Forgot Password? on the Sign In page (see 2.3)."],
], [2.3, 4.2])

doc.save(OUT)
print("Saved:", OUT)
print(f"{fig_no} figures; {len(missing)} placeholders waiting for screenshots:")
for m in missing:
    print("  -", m)
