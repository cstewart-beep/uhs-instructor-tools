// ==UserScript==
// @name         UHS Portal - UPDATE Manager
// @namespace    uhs-update-manager
// @version      1.0
// @description  Adds an UPDATE button for syncing courses, documents and student photos.
// @match        https://uhsinstructorportal.ca/*
// @match        https://www.uhsinstructorportal.ca/*
// @grant        GM_xmlhttpRequest
// @connect      script.google.com
// @connect      googleusercontent.com
// ==/UserScript==

(function () {
    'use strict';
    const UHS_DRIVE_API =
    'https://script.google.com/a/macros/usafety.ca/s/AKfycbwT8wEDwRljpJckPSdjY5Up-rD5pv2ArafCmoBXndhfRrw-eqAIf27_dQif14WjIE4U/exec';

    /************************************************************
     * ADD UPDATE BUTTON
     ************************************************************/

    function addUpdateButton() {

        if (document.getElementById('uhs-master-update-button')) {
            return;
        }

        const button = document.createElement('button');

        button.id = 'uhs-master-update-button';
        button.type = 'button';
        button.textContent = 'UPDATE';

        button.style.position = 'fixed';
        button.style.right = '25px';
        button.style.bottom = '80px';
        button.style.zIndex = '999999';

        button.style.background = '#3b356d';
        button.style.color = '#ffffff';
        button.style.border = 'none';
        button.style.borderRadius = '6px';

        button.style.padding = '13px 24px';
        button.style.fontSize = '16px';
        button.style.fontWeight = 'bold';

        button.style.cursor = 'pointer';
        button.style.boxShadow =
            '0 3px 10px rgba(0,0,0,.30)';

        button.addEventListener(
            'click',
            openUpdatePanel
        );

        document.body.appendChild(button);
    }


    /************************************************************
     * OPEN UPDATE PANEL
     ************************************************************/

    function openUpdatePanel() {

        if (
            document.getElementById(
                'uhs-update-overlay'
            )
        ) {
            return;
        }

        const overlay =
            document.createElement('div');

        overlay.id =
            'uhs-update-overlay';


        overlay.innerHTML = `
            <div id="uhs-update-window">

                <div id="uhs-update-header">

                    <div>
                        <div class="uhs-update-title">
                            UHS UPDATE
                        </div>

                        <div class="uhs-update-subtitle">
                            Portal Sync Manager
                        </div>
                    </div>

                    <button
                        id="uhs-update-close"
                        type="button"
                    >
                        ×
                    </button>

                </div>


                <div id="uhs-update-body">

                    <div class="uhs-update-intro">

                        This tool will synchronize
                        information from the UHS
                        instructor course folders
                        with the Instructor Portal.

                    </div>


                    <div class="uhs-update-section">

                        <div class="uhs-section-icon">
                            1
                        </div>

                        <div class="uhs-section-content">

                            <div class="uhs-section-title">
                                Upcoming Courses
                            </div>

                            <div class="uhs-section-description">
                                Compare courses in the
                                registration sheet with
                                courses already in the portal.
                            </div>

                            <div
                                class="uhs-status"
                                id="uhs-course-status"
                            >
                                Not scanned yet
                            </div>

                        </div>

                    </div>


                    <div class="uhs-update-section">

                        <div class="uhs-section-icon">
                            2
                        </div>

                        <div class="uhs-section-content">

                            <div class="uhs-section-title">
                                Course Documents
                            </div>

                            <div class="uhs-section-description">

                                Check course folders for:

                                <br><br>

                                ROSTER • HAZARD • PERMIT •
                                PLAN • EXAM • SUMMATIVE •
                                TEMPS • FEEDBACK

                            </div>

                            <div
                                class="uhs-status"
                                id="uhs-document-status"
                            >
                                Not scanned yet
                            </div>

                        </div>

                    </div>


                    <div class="uhs-update-section">

                        <div class="uhs-section-icon">
                            3
                        </div>

                        <div class="uhs-section-content">

                            <div class="uhs-section-title">
                                Student Photos
                            </div>

                            <div class="uhs-section-description">

                                Match photos in the PHOTOS
                                folder to students using the
                                SRN filename.

                                <br><br>

                                Example:
                                <b>SRN10738.jpg</b>

                            </div>

                            <div
                                class="uhs-status"
                                id="uhs-photo-status"
                            >
                                Not scanned yet
                            </div>

                        </div>

                    </div>


                    <div id="uhs-current-page-info"></div>


                    <div class="uhs-update-note">

                        Version 1 is scan-only.
                        Nothing will be uploaded or
                        created until the synchronization
                        checks are finished.

                    </div>

                </div>


                <div id="uhs-update-footer">

                    <button
                        id="uhs-update-cancel"
                        type="button"
                    >
                        Close
                    </button>

                    <button
                        id="uhs-update-scan"
                        type="button"
                    >
                        Scan for Updates
                    </button>

                </div>

            </div>
        `;


        addUpdateStyles();

        document.body.appendChild(
            overlay
        );


        document
            .getElementById(
                'uhs-update-close'
            )
            .addEventListener(
                'click',
                closeUpdatePanel
            );


        document
            .getElementById(
                'uhs-update-cancel'
            )
            .addEventListener(
                'click',
                closeUpdatePanel
            );


        document
            .getElementById(
                'uhs-update-scan'
            )
            .addEventListener(
                'click',
                scanPortalPage
            );


        showCurrentPageInformation();
    }


    /************************************************************
     * CURRENT PORTAL PAGE
     ************************************************************/

    function showCurrentPageInformation() {

        const info =
            document.getElementById(
                'uhs-current-page-info'
            );


        const courseMatch =
            window.location.pathname.match(
                /\/course\/view\/(\d+)/
            );


        if (courseMatch) {

            info.innerHTML = `
                <div class="uhs-page-info">
                    Current portal course:
                    <b>${courseMatch[1]}</b>
                </div>
            `;

        } else {

            info.innerHTML = `
                <div class="uhs-page-info">
                    Portal page:
                    <b>${escapeHtml(
                        window.location.pathname
                    )}</b>
                </div>
            `;
        }
    }


    /************************************************************
     * SCAN BUTTON
     *
     * For now this verifies the portal-side UPDATE
     * tool is working.
     *
     * Next we will connect it to Google Apps Script.
     ************************************************************/

function scanPortalPage() {

    const scanButton =
        document.getElementById(
            'uhs-update-scan'
        );

    const courseStatus =
        document.getElementById(
            'uhs-course-status'
        );

    const documentStatus =
        document.getElementById(
            'uhs-document-status'
        );

    const photoStatus =
        document.getElementById(
            'uhs-photo-status'
        );


    scanButton.disabled = true;

    scanButton.textContent =
        'Scanning Drive...';


    courseStatus.innerHTML =
        '<span class="uhs-waiting">' +
        'Connecting to Shared Drive...' +
        '</span>';

    documentStatus.innerHTML =
        '<span class="uhs-waiting">' +
        'Waiting for course scan...' +
        '</span>';

    photoStatus.innerHTML =
        '<span class="uhs-waiting">' +
        'Waiting for course scan...' +
        '</span>';


    GM_xmlhttpRequest({

        method: 'GET',

        url:
            UHS_DRIVE_API +
            '?action=courses',

        anonymous: false,

        timeout: 20000,


        onload: function (response) {

            try {

                console.log(
                    'UHS Drive response status:',
                    response.status
                );

                console.log(
                    'UHS Drive response URL:',
                    response.finalUrl
                );

                console.log(
                    'UHS Drive response text:',
                    response.responseText
                );


                const data =
                    JSON.parse(
                        response.responseText
                    );


                if (!data.success) {

                    throw new Error(
                        data.error ||
                        'Drive scan failed.'
                    );
                }


                showDriveInventory(
                    data
                );


                scanButton.disabled =
                    false;

                scanButton.textContent =
                    'Scan Again';


            } catch (error) {

                console.error(
                    'UHS UPDATE Drive error:',
                    error,
                    response.responseText
                );


                courseStatus.innerHTML =
                    '<span class="uhs-error">' +
                    'Drive connection failed: ' +
                    escapeHtml(
                        error.message
                    ) +
                    '</span>';


                documentStatus.innerHTML =
                    '<span class="uhs-waiting">' +
                    'Not scanned' +
                    '</span>';

                photoStatus.innerHTML =
                    '<span class="uhs-waiting">' +
                    'Not scanned' +
                    '</span>';


                scanButton.disabled =
                    false;

                scanButton.textContent =
                    'Try Again';
            }
        },


        ontimeout: function () {

            console.error(
                'UHS UPDATE Drive request timed out.'
            );


            courseStatus.innerHTML =
                '<span class="uhs-error">' +
                'Drive scan timed out.' +
                '</span>';


            documentStatus.innerHTML =
                '<span class="uhs-waiting">' +
                'Not scanned' +
                '</span>';

            photoStatus.innerHTML =
                '<span class="uhs-waiting">' +
                'Not scanned' +
                '</span>';


            scanButton.disabled =
                false;

            scanButton.textContent =
                'Try Again';
        },


        onerror: function (error) {

            console.error(
                'UHS UPDATE request failed:',
                error
            );


            courseStatus.innerHTML =
                '<span class="uhs-error">' +
                'Could not reach the Drive service.' +
                '</span>';


            documentStatus.innerHTML =
                '<span class="uhs-waiting">' +
                'Not scanned' +
                '</span>';

            photoStatus.innerHTML =
                '<span class="uhs-waiting">' +
                'Not scanned' +
                '</span>';


            scanButton.disabled =
                false;

            scanButton.textContent =
                'Try Again';
        }

    });
}
    function showDriveInventory(data) {

    const courseStatus =
        document.getElementById(
            'uhs-course-status'
        );

    const documentStatus =
        document.getElementById(
            'uhs-document-status'
        );

    const photoStatus =
        document.getElementById(
            'uhs-photo-status'
        );


    const courses =
        Array.isArray(data.courses)
            ? data.courses
            : [];


    courseStatus.innerHTML =
        '<span class="uhs-working">' +
        'Drive connected ✓<br>' +
        courses.length +
        ' course folder(s) found.' +
        '</span>';


    let documentFiles = 0;
    let photoFiles = 0;


    courses.forEach(course => {

        const folders =
            course.folders || {};


        [
            'ROSTER',
            'HAZARD',
            'PERMIT',
            'PLAN',
            'EXAM',
            'SUMMATIVE',
            'TEMPS',
            'FEEDBACK'
        ].forEach(name => {

            if (
                folders[name] &&
                folders[name].exists
            ) {

                documentFiles +=
                    Number(
                        folders[name].fileCount || 0
                    );
            }
        });


        if (
            folders.PHOTOS &&
            folders.PHOTOS.exists
        ) {

            photoFiles +=
                Number(
                    folders.PHOTOS.fileCount || 0
                );
        }
    });


    documentStatus.innerHTML =
        '<span class="uhs-working">' +
        documentFiles +
        ' course document file(s) found.' +
        '</span>';


    photoStatus.innerHTML =
        '<span class="uhs-working">' +
        photoFiles +
        ' student photo file(s) found.' +
        '</span>';


    addCourseInventoryList(
    courses
);

addUploadAllControl(
    courses
);
        addPhotoMatchControl(
    courses
);
}


/************************************************************
 * READ COURSES VISIBLE ON CURRENT PORTAL PAGE
 ************************************************************/

function getPortalCoursesFromCurrentPage() {

    const rows =
        Array.from(
            document.querySelectorAll(
                'table tbody tr'
            )
        );

    const courses = [];


    rows.forEach(row => {

        const cells =
            Array.from(
                row.querySelectorAll('td')
            );


        if (cells.length < 4) {
            return;
        }


        const text =
            cells
                .map(cell =>
                    cell.innerText.trim()
                )
                .join(' | ');


        const link =
            row.querySelector(
                'a[href*="/course/view/"]'
            );


        let portalId = '';


        if (link) {

            const match =
                link.href.match(
                    /\/course\/view\/(\d+)/
                );


            if (match) {
                portalId = match[1];
            }
        }


        courses.push({
            text,
            portalId,
            row
        });
    });


    return courses;
}


/************************************************************
 * MATCH DRIVE COURSES TO PORTAL COURSES
 ************************************************************/

function matchDriveCoursesToPortal(
    driveCourses
) {

    const portalCourses =
        getPortalCoursesFromCurrentPage();


    return driveCourses.map(
        driveCourse => {

            const driveName =
                normalizeCourseText(
                    driveCourse.name
                );


            let bestMatch = null;


            portalCourses.forEach(
                portalCourse => {

                    const portalText =
                        normalizeCourseText(
                            portalCourse.text
                        );


                    const score =
                        courseMatchScore(
                            driveName,
                            portalText
                        );


                    if (
                        !bestMatch ||
                        score > bestMatch.score
                    ) {

                        bestMatch = {
                            ...portalCourse,
                            score
                        };
                    }
                }
            );


            return {
                driveCourse,
                portalMatch:
                    bestMatch &&
                    bestMatch.score >= 3
                        ? bestMatch
                        : null
            };
        }
    );
}


/************************************************************
 * NORMALIZE COURSE TEXT
 ************************************************************/

function normalizeCourseText(value) {

    return String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}


/************************************************************
 * SIMPLE COURSE MATCH SCORE
 ************************************************************/

function courseMatchScore(
    driveText,
    portalText
) {

    const driveWords =
        driveText.split(' ');

    const portalWords =
        portalText.split(' ');


    let score = 0;


    driveWords.forEach(word => {

        if (
            word.length >= 3 &&
            portalWords.includes(word)
        ) {

            score++;
        }
    });


    return score;
}


/************************************************************
 * SHOW COURSE INVENTORY + PORTAL MATCH
 ************************************************************/

function addCourseInventoryList(courses) {

    let existing =
        document.getElementById(
            'uhs-drive-course-list'
        );


    if (existing) {
        existing.remove();
    }


    const container =
        document.createElement('div');


    container.id =
        'uhs-drive-course-list';


    container.style.marginTop =
        '15px';


    container.innerHTML = `
        <div
            style="
                font-weight:bold;
                margin-bottom:8px;
                color:#333;
            "
        >
            Course folders found
        </div>
    `;


    const matches =
        matchDriveCoursesToPortal(
            courses
        );


    matches.forEach(match => {

        const course =
            match.driveCourse;


        const folders =
            course.folders || {};


        const photos =
            folders.PHOTOS &&
            folders.PHOTOS.exists
                ? folders.PHOTOS.fileCount
                : 0;


        let docs = 0;


        [
            'ROSTER',
            'HAZARD',
            'PERMIT',
            'PLAN',
            'EXAM',
            'SUMMATIVE',
            'TEMPS',
            'FEEDBACK'
        ].forEach(name => {

            if (
                folders[name] &&
                folders[name].exists
            ) {

                docs +=
                    Number(
                        folders[name].fileCount || 0
                    );
            }
        });


        const item =
            document.createElement('div');


        item.style.padding =
            '10px';

        item.style.marginBottom =
            '8px';

        item.style.background =
            '#f4f6f8';

        item.style.border =
            '1px solid #ddd';

        item.style.borderRadius =
            '5px';

        item.style.fontSize =
            '13px';


        let portalLine;


        if (match.portalMatch) {

            portalLine = `
                <div
                    style="
                        color:#29813b;
                        margin-top:5px;
                        font-weight:bold;
                    "
                >
                    ✓ Portal course found
                    ${
                        match.portalMatch.portalId
                            ? ' — ID ' +
                              escapeHtml(
                                  match.portalMatch.portalId
                              )
                            : ''
                    }
                </div>
            `;

        } else {

            portalLine = `
                <div
                    style="
                        color:#b26a00;
                        margin-top:5px;
                        font-weight:bold;
                    "
                >
                    ⚠ No matching portal course found
                </div>
            `;
        }


        item.innerHTML = `
            <b>
                ${escapeHtml(course.name)}
            </b>

            ${portalLine}

            <div style="margin-top:5px;">
                Students.csv:
                ${course.studentsCsv ? '✓' : '—'}

                &nbsp; | &nbsp;

                Documents:
                ${docs}

                &nbsp; | &nbsp;

                Photos:
                ${photos}
            </div>
        `;


        container.appendChild(
            item
        );
    });


    const body =
        document.getElementById(
            'uhs-update-body'
        );


    body.appendChild(
        container
    );
}
    /************************************************************
 * SUMMATIVE TEST CONTROL
 ************************************************************/

function addSummativeTestControl(courses) {

    const courseId =
        getCurrentPortalCourseId();


    /*
     * Only show this test while viewing one specific course.
     */
    if (!courseId) {
        return;
    }


    const driveCourse =
        findDriveCourseForCurrentPage(
            courses
        );


    if (!driveCourse) {

        addUploadMessage(
            'SUMMATIVE TEST',
            'Could not confidently match this portal course to a Drive course folder.',
            '#b26a00'
        );

        return;
    }


    const folders =
        driveCourse.folders || {};


    const summativeFolder =
        folders.SUMMATIVE;


    if (
        !summativeFolder ||
        !summativeFolder.exists
    ) {

        addUploadMessage(
            'SUMMATIVE TEST',
            'Matched the Drive course, but the SUMMATIVE folder was not found.',
            '#b26a00'
        );

        return;
    }


    const files =
        Array.isArray(
            summativeFolder.files
        )
            ? summativeFolder.files
            : [];


    if (files.length === 0) {

        addUploadMessage(
            'SUMMATIVE TEST',
            'Matched the Drive course, but there is no file in the SUMMATIVE folder.',
            '#777'
        );

        return;
    }


    if (files.length > 1) {

        addUploadMessage(
            'SUMMATIVE TEST',
            'There is more than one file in the SUMMATIVE folder. Leave only the file that should be uploaded for this test.',
            '#b3261e'
        );

        return;
    }


    if (
        portalSummativeAlreadyUploaded()
    ) {

        addUploadMessage(
            'SUMMATIVE TEST',
            'The portal already has a Summative Evaluation document, so the test will not upload another one.',
            '#29813b'
        );

        return;
    }


    const file =
        files[0];


    const container =
        document.createElement(
            'div'
        );


    container.id =
        'uhs-summative-test';


    container.style.marginTop =
        '15px';

    container.style.padding =
        '14px';

    container.style.border =
        '1px solid #9ec5e5';

    container.style.background =
        '#eef7ff';

    container.style.borderRadius =
        '6px';


    container.innerHTML = `

        <div
            style="
                font-weight:bold;
                font-size:15px;
                margin-bottom:7px;
            "
        >
            SUMMATIVE Upload Test
        </div>

        <div
            style="
                font-size:13px;
                line-height:1.5;
            "
        >
            <b>Portal course ID:</b>
            ${escapeHtml(courseId)}

            <br>

            <b>Drive course:</b>
            ${escapeHtml(
                driveCourse.name
            )}

            <br>

            <b>File:</b>
            ${escapeHtml(
                file.name
            )}
        </div>

        <button
            id="uhs-upload-summative-test"
            type="button"
            style="
                margin-top:12px;
                padding:9px 14px;
                border:none;
                border-radius:5px;
                background:#5d93c2;
                color:white;
                font-weight:bold;
                cursor:pointer;
            "
        >
            Upload SUMMATIVE
        </button>

        <div
            id="uhs-summative-result"
            style="
                margin-top:9px;
                font-size:13px;
            "
        ></div>
    `;


    document
        .getElementById(
            'uhs-update-body'
        )
        .appendChild(
            container
        );


    document
        .getElementById(
            'uhs-upload-summative-test'
        )
        .addEventListener(
            'click',
            function () {

                uploadSummativeTest(
                    file,
                    courseId
                );
            }
        );
}
/************************************************************
 * MATCH CURRENT PORTAL COURSE TO DRIVE COURSE
 ************************************************************/

function findDriveCourseForCurrentPage(courses) {

    /*
     * Make a temporary copy of the portal page
     * and remove our UPDATE window from that copy.
     *
     * This prevents the Drive course name shown inside
     * UPDATE from accidentally affecting the match.
     */
    const pageCopy =
        document.body.cloneNode(true);

    const updateOverlay =
        pageCopy.querySelector(
            '#uhs-update-overlay'
        );

    if (updateOverlay) {
        updateOverlay.remove();
    }


    const portalPageText =
        normalizeCourseText(
            pageCopy.innerText
        );


    console.log(
        'Portal course text used for matching:',
        portalPageText
    );


    let best = null;


    courses.forEach(course => {

        const driveText =
            normalizeCourseText(
                course.name
            );


        const score =
            courseMatchScore(
                driveText,
                portalPageText
            );


        console.log(
            'Course match candidate:',
            course.name,
            'score:',
            score
        );


        if (
            !best ||
            score > best.score
        ) {

            best = {
                course,
                score
            };
        }
    });


    /*
     * Our folders contain several identifying pieces:
     *
     * Aug 20-21 2026
     * TCP 2 Day
     * Carla Stewart
     *
     * Require at least 6 matching meaningful words/numbers
     * before trusting the match.
     */
    if (
        !best ||
        best.score < 6
    ) {

        console.warn(
            'No confident Drive course match.',
            best
        );

        return null;
    }


    console.log(
        'Matched Drive course:',
        best.course.name,
        'score:',
        best.score
    );


    return best.course;
}

/************************************************************
 * CHECK IF SUMMATIVE ALREADY EXISTS IN PORTAL
 ************************************************************/

function portalSummativeAlreadyUploaded() {

    const rows =
        Array.from(
            document.querySelectorAll(
                'table tbody tr'
            )
        );

    const row =
        rows.find(row =>
            /summative evaluation/i.test(
                row.innerText
            )
        );

    if (!row) {
        return false;
    }


    const uploadButton =
        Array.from(
            row.querySelectorAll(
                '[onclick]'
            )
        ).find(element =>
            /uploadfile\s*\(/i.test(
                element.getAttribute(
                    'onclick'
                ) || ''
            )
        );


    return !uploadButton;
}


/************************************************************
 * STATUS MESSAGE BOX
 ************************************************************/

function addUploadMessage(
    title,
    message,
    color
) {

    const existing =
        document.getElementById(
            'uhs-summative-test'
        );

    if (existing) {
        existing.remove();
    }


    const box =
        document.createElement(
            'div'
        );

    box.id =
        'uhs-summative-test';

    box.style.marginTop =
        '15px';

    box.style.padding =
        '12px';

    box.style.border =
        '1px solid #ddd';

    box.style.borderRadius =
        '6px';

    box.innerHTML = `

        <div
            style="
                font-weight:bold;
                margin-bottom:5px;
            "
        >
            ${escapeHtml(title)}
        </div>

        <div
            style="
                color:${color};
                font-size:13px;
            "
        >
            ${escapeHtml(message)}
        </div>
    `;

    document
        .getElementById(
            'uhs-update-body'
        )
        .appendChild(
            box
        );
}

/************************************************************
 * CURRENT PORTAL COURSE ID
 ************************************************************/

function getCurrentPortalCourseId() {

    const match =
        window.location.pathname.match(
            /\/course\/view\/(\d+)/
        );


    return match
        ? match[1]
        : '';
}
    /************************************************************
     * CLOSE PANEL
     ************************************************************/

    function closeUpdatePanel() {

        const overlay =
            document.getElementById(
                'uhs-update-overlay'
            );

        if (overlay) {
            overlay.remove();
        }
    }


    /************************************************************
     * STYLES
     ************************************************************/

    function addUpdateStyles() {

        if (
            document.getElementById(
                'uhs-update-styles'
            )
        ) {
            return;
        }

        const style =
            document.createElement('style');

        style.id =
            'uhs-update-styles';


        style.textContent = `

            #uhs-update-overlay {

                position: fixed;

                top: 0;
                left: 0;
                right: 0;
                bottom: 0;

                background:
                    rgba(0,0,0,.45);

                z-index: 999998;

                display: flex;

                align-items: center;
                justify-content: center;

                font-family:
                    Arial,
                    sans-serif;
            }


            #uhs-update-window {

                width: 720px;

                max-width: 92vw;
                max-height: 88vh;

                background: white;

                border-radius: 8px;

                box-shadow:
                    0 15px 50px
                    rgba(0,0,0,.35);

                overflow: hidden;

                display: flex;

                flex-direction: column;
            }


            #uhs-update-header {

                background: #3b356d;

                color: white;

                padding: 18px 22px;

                display: flex;

                align-items: center;
                justify-content:
                    space-between;
            }


            .uhs-update-title {

                font-size: 23px;

                font-weight: bold;

                letter-spacing: .5px;
            }


            .uhs-update-subtitle {

                margin-top: 3px;

                opacity: .85;

                font-size: 13px;
            }


            #uhs-update-close {

                border: none;

                background: transparent;

                color: white;

                font-size: 30px;

                cursor: pointer;
            }


            #uhs-update-body {

                padding: 20px;

                overflow-y: auto;
            }


            .uhs-update-intro {

                margin-bottom: 18px;

                color: #555;

                line-height: 1.5;
            }


            .uhs-update-section {

                display: flex;

                gap: 15px;

                border:
                    1px solid #ddd;

                border-radius: 7px;

                padding: 15px;

                margin-bottom: 13px;

                background:
                    #fafafa;
            }


            .uhs-section-icon {

                width: 34px;
                height: 34px;

                min-width: 34px;

                border-radius: 50%;

                background:
                    #5d93c2;

                color: white;

                display: flex;

                align-items: center;
                justify-content: center;

                font-weight: bold;
            }


            .uhs-section-content {

                flex: 1;
            }


            .uhs-section-title {

                font-size: 17px;

                font-weight: bold;

                color: #333;

                margin-bottom: 6px;
            }


            .uhs-section-description {

                color: #666;

                font-size: 13px;

                line-height: 1.45;
            }


            .uhs-status {

                margin-top: 10px;

                font-size: 13px;

                font-weight: bold;

                color: #777;
            }


            .uhs-working {

                color: #29813b;
            }


            .uhs-waiting {

                color: #9b6a17;
            }
.uhs-error {
    color: #b3261e;
}

            .uhs-page-info {

                margin-top: 15px;

                padding: 10px 12px;

                background:
                    #eef4f8;

                border-radius: 5px;

                font-size: 13px;
            }


            .uhs-update-note {

                margin-top: 15px;

                padding: 12px;

                background:
                    #fff8dd;

                border-left:
                    4px solid
                    #e0b84f;

                color: #665522;

                font-size: 13px;

                line-height: 1.4;
            }


            #uhs-update-footer {

                border-top:
                    1px solid #ddd;

                padding: 15px 20px;

                display: flex;

                justify-content:
                    flex-end;

                gap: 10px;
            }


            #uhs-update-footer button {

                padding:
                    10px 17px;

                border-radius: 5px;

                cursor: pointer;

                font-size: 14px;
            }


            #uhs-update-cancel {

                border:
                    1px solid #bbb;

                background: white;

                color: #555;
            }


            #uhs-update-scan {

                border: none;

                background:
                    #5d93c2;

                color: white;

                font-weight: bold;
            }


            #uhs-update-scan:disabled {

                opacity: .5;

                cursor: wait;
            }

        `;


        document.head.appendChild(
            style
        );
    }


    /************************************************************
     * HTML SAFETY
     ************************************************************/

    function escapeHtml(value) {

        return String(
            value || ''
        )
            .replace(
                /&/g,
                '&amp;'
            )
            .replace(
                /</g,
                '&lt;'
            )
            .replace(
                />/g,
                '&gt;'
            )
            .replace(
                /"/g,
                '&quot;'
            )
            .replace(
                /'/g,
                '&#039;'
            );
    }


    /************************************************************
     * START
     ************************************************************/

    if (
        document.readyState ===
        'loading'
    ) {

        document.addEventListener(
            'DOMContentLoaded',
            addUpdateButton
        );

    } else {

        addUpdateButton();
    }


    /*
     * Portal pages occasionally redraw content,
     * so make sure the button remains present.
     */

    const observer =
        new MutationObserver(
            addUpdateButton
        );


    observer.observe(
        document.documentElement,
        {
            childList: true,
            subtree: true
        }
    );

    /************************************************************
 * GET doc_ins_id FROM CURRENT PORTAL COURSE
 ************************************************************/

function getPortalDocInsId() {

    const elements =
        Array.from(
            document.querySelectorAll(
                '[onclick]'
            )
        );


    for (const element of elements) {

        const onclick =
            element.getAttribute(
                'onclick'
            ) || '';


        /*
         * Empty document slot:
         * uploadfile('2','90')
         */
        let match =
            onclick.match(
                /uploadfile\(\s*['"]\d+['"]\s*,\s*['"](\d+)['"]\s*\)/
            );


        if (match) {
            return match[1];
        }


        /*
         * Existing document:
         * Viewdocs('90', ...)
         */
        match =
            onclick.match(
                /Viewdocs\(\s*['"](\d+)['"]/
            );


        if (match) {
            return match[1];
        }
    }


    return '';
}


/************************************************************
 * GET FILE FROM GOOGLE DRIVE THROUGH APPS SCRIPT
 ************************************************************/

function getDriveFile(fileId) {

    return new Promise(
        (resolve, reject) => {
console.log(
    'Drive file ID being requested:',
    fileId
);

console.log(
    'Drive file URL being requested:',
    UHS_DRIVE_API +
    '?action=file&fileId=' +
    encodeURIComponent(fileId)
);
            GM_xmlhttpRequest({

                method: 'GET',

                url:
                    UHS_DRIVE_API +
                    '?action=file&fileId=' +
                    encodeURIComponent(
                        fileId
                    ),

                anonymous: false,


                onload: function(response) {

                    try {

                        console.log(
                            'Drive file response:',
                            response.status
                        );


                        const data =
                            JSON.parse(
                                response.responseText
                            );


                        if (!data.success) {

                            throw new Error(
                                data.error ||
                                'Drive file request failed.'
                            );
                        }


                        if (!data.base64) {

                            throw new Error(
                                'Drive returned no file data.'
                            );
                        }


                        resolve(data);


                    } catch (error) {

                        reject(error);
                    }
                },


                onerror: function(error) {

                    console.error(
                        'Drive file request error:',
                        error
                    );


                    reject(
                        new Error(
                            'Could not retrieve the PDF from Drive.'
                        )
                    );
                }
            });
        }
    );
}


/************************************************************
 * CONVERT DRIVE BASE64 DATA INTO A REAL BROWSER FILE
 ************************************************************/

function driveDataToFile(data) {

    const binary =
        atob(
            data.base64
        );


    const bytes =
        new Uint8Array(
            binary.length
        );


    for (
        let i = 0;
        i < binary.length;
        i++
    ) {

        bytes[i] =
            binary.charCodeAt(i);
    }


    return new File(

        [bytes],

        data.name ||
            'SUMMATIVE.pdf',

        {
            type:
                data.mimeType ||
                'application/pdf'
        }
    );
}


/************************************************************
 * SUMMATIVE TEST UPLOAD
 *
 * CONFIRMED PORTAL REQUEST:
 *
 * POST /file_upload/save
 *
 * file
 * program_id  = 1
 * course_id   = current course
 * doc_ins_id  = read from portal
 * document_id = 8
 ************************************************************/

async function uploadSummativeTest(
    driveFile,
    courseId
) {

    const button =
        document.getElementById(
            'uhs-upload-summative-test'
        );


    const result =
        document.getElementById(
            'uhs-summative-result'
        );


    if (
        !button ||
        !result
    ) {
        return;
    }


    /********************************************************
     * DOUBLE CHECK PORTAL HAS NOT ALREADY RECEIVED IT
     ********************************************************/

    if (
        portalSummativeAlreadyUploaded()
    ) {

        result.innerHTML =
            '<span class="uhs-error">' +
            'Stopped: this portal course already has a Summative Evaluation.' +
            '</span>';

        return;
    }


    /********************************************************
     * GET PORTAL DOCUMENT INSTANCE ID
     ********************************************************/

    const docInsId =
        getPortalDocInsId();


    if (!docInsId) {

        result.innerHTML =
            '<span class="uhs-error">' +
            'Could not determine doc_ins_id from this course page.' +
            '</span>';

        return;
    }


    /********************************************************
     * FINAL HUMAN CONFIRMATION
     ********************************************************/

    const confirmed =
        window.confirm(

            'SUMMATIVE TEST UPLOAD\n\n' +

            'Portal Course ID: ' +
            courseId +
            '\n\n' +

            'Drive file: ' +
            driveFile.name +
            '\n\n' +

            'doc_ins_id: ' +
            docInsId +
            '\n' +

            'document_id: 8\n\n' +

            'Upload this PDF to the Summative Evaluation slot?'
        );


    if (!confirmed) {
        return;
    }


    button.disabled = true;

    button.textContent =
        'Getting PDF...';


    result.innerHTML =
        '<span class="uhs-waiting">' +
        'Retrieving file from Shared Drive...' +
        '</span>';


    try {

        /****************************************************
         * STEP 1 — RETRIEVE DRIVE FILE
         ****************************************************/

        const driveData =
            await getDriveFile(
                driveFile.id
            );


        const file =
            driveDataToFile(
                driveData
            );


        console.log(
            'Retrieved Drive file:',
            file.name,
            file.type,
            file.size
        );


        /****************************************************
         * STEP 2 — BUILD EXACT PORTAL FORM DATA
         ****************************************************/

        const form =
            new FormData();


        form.append(
            'file',
            file,
            file.name
        );


        form.append(
            'program_id',
            '1'
        );


        form.append(
            'course_id',
            String(courseId)
        );


        form.append(
            'doc_ins_id',
            String(docInsId)
        );


        /*
         * Confirmed manually for Summative Evaluation.
         */
        form.append(
            'document_id',
            '8'
        );


        /****************************************************
         * STEP 3 — GET CURRENT CSRF TOKEN
         ****************************************************/

        const csrf =
            document
                .querySelector(
                    'meta[name="csrf-token"]'
                )
                ?.getAttribute(
                    'content'
                ) || '';


        const headers = {
            'X-Requested-With':
                'XMLHttpRequest'
        };


        if (csrf) {

            headers[
                'X-CSRF-TOKEN'
            ] = csrf;
        }


        /****************************************************
         * STEP 4 — SEND TO UHS PORTAL
         ****************************************************/

        button.textContent =
            'Uploading...';


        result.innerHTML =
            '<span class="uhs-waiting">' +
            'Uploading SUMMATIVE to the portal...' +
            '</span>';


        const response =
            await fetch(

                '/file_upload/save',

                {
                    method: 'POST',

                    credentials:
                        'same-origin',

                    headers:
                        headers,

                    body:
                        form
                }
            );


        const responseText =
            await response.text();


        console.log(
            'SUMMATIVE portal status:',
            response.status
        );


        console.log(
            'SUMMATIVE portal response:',
            responseText
        );


        /****************************************************
         * STEP 5 — VALIDATE RESPONSE
         ****************************************************/

        if (!response.ok) {

            throw new Error(
                'Portal returned HTTP ' +
                response.status
            );
        }


        if (
            /page expired/i.test(
                responseText
            )
        ) {

            throw new Error(
                'Portal session or CSRF token expired.'
            );
        }


        /*
         * The portal normally returns JSON for this endpoint.
         * We don't require a particular wording yet because
         * we've already confirmed HTTP success manually.
         */


        /****************************************************
         * SUCCESS
         ****************************************************/

        result.innerHTML =
            '<span class="uhs-working">' +
            '✓ SUMMATIVE uploaded. Refresh the course page to verify it.' +
            '</span>';


        button.textContent =
            'Uploaded ✓';

        button.disabled =
            true;


    } catch (error) {

        console.error(
            'SUMMATIVE upload failed:',
            error
        );


        result.innerHTML =
            '<span class="uhs-error">' +
            'Upload failed: ' +
            escapeHtml(
                error.message
            ) +
            '</span>';


        button.disabled =
            false;

        button.textContent =
            'Try SUMMATIVE Upload Again';
    }
}
    /************************************************************
 * UHS DOCUMENT UPLOAD DEFINITIONS
 ************************************************************/

/************************************************************
 * UHS DOCUMENT DEFINITIONS
 ************************************************************/

const UHS_DOCUMENT_TYPES = [
    {
        folder: 'ROSTER',
        label: 'Student Roster'
    },
    {
        folder: 'HAZARD',
    label: 'Hazard Assessmment'
    },
    {
        folder: 'PLAN',
        label: 'Traffic Control Plan'
    },
    {
        folder: 'FEEDBACK',
        label: 'Student Feedback Form'
    },
    {
        folder: 'SUMMATIVE',
        label: 'Summative Evaluation'
    },
    {
        folder: 'EXAM',
        label: 'Exams'
    },
    {
        folder: 'PERMIT',
        label: 'Permit File'
    },
    {
        folder: 'TEMPS',
        label: 'Copy of Temp Certs'
    }
];
    /************************************************************
 * UPLOAD ALL CONTROL
 ************************************************************/

function addUploadAllControl(courses) {

    const courseId =
        getCurrentPortalCourseId();

    if (!courseId) {
        return;
    }


    const driveCourse =
        findDriveCourseForCurrentPage(
            courses
        );


    if (!driveCourse) {

        addUploadMessage(
            'COURSE DOCUMENTS',
            'Could not confidently match this portal course to a Drive course folder.',
            '#b26a00'
        );

        return;
    }


    const folders =
        driveCourse.folders || {};


    const documentStates =
        UHS_DOCUMENT_TYPES.map(
            definition =>
                inspectDocumentForUpload(
                    definition,
                    folders
                )
        );


    const ready =
        documentStates.filter(
            item =>
                item.status === 'ready'
        );


    const existing =
        document.getElementById(
            'uhs-upload-all-panel'
        );

    if (existing) {
        existing.remove();
    }


    const panel =
        document.createElement(
            'div'
        );

    panel.id =
        'uhs-upload-all-panel';

    panel.style.marginTop =
        '15px';

    panel.style.padding =
        '14px';

    panel.style.border =
        '1px solid #9ec5e5';

    panel.style.background =
        '#eef7ff';

    panel.style.borderRadius =
        '6px';


    let rowsHtml = '';


    documentStates.forEach(item => {

        let statusText = '';
        let statusColor = '#777';


        if (
            item.status === 'ready'
        ) {

            statusText =
                'Ready — ' +
                item.file.name;

            statusColor =
                '#1f6f43';
        }


        if (
            item.status ===
            'already-uploaded'
        ) {

            statusText =
                'Already uploaded ✓';

            statusColor =
                '#29813b';
        }


        if (
            item.status === 'no-file'
        ) {

            statusText =
                'No file in Drive';

            statusColor =
                '#777';
        }


        if (
            item.status ===
            'multiple-files'
        ) {

            statusText =
                'More than one file in Drive';

            statusColor =
                '#b3261e';
        }


        if (
            item.status ===
            'portal-row-not-found'
        ) {

            statusText =
                'Portal document row not found';

            statusColor =
                '#b3261e';
        }


        rowsHtml += `
            <div
                style="
                    display:flex;
                    justify-content:space-between;
                    gap:15px;
                    padding:7px 0;
                    border-bottom:1px solid #dbe6ef;
                    font-size:13px;
                "
            >
                <div>
                    <b>
                        ${escapeHtml(
                            item.definition.folder
                        )}
                    </b>
                </div>

                <div
                    id="uhs-doc-status-${escapeHtml(
                        item.definition.folder
                    )}"
                    style="
                        color:${statusColor};
                        text-align:right;
                    "
                >
                    ${escapeHtml(
                        statusText
                    )}
                </div>
            </div>
        `;
    });


    panel.innerHTML = `

        <div
            style="
                font-weight:bold;
                font-size:15px;
                margin-bottom:5px;
            "
        >
            Course Documents
        </div>

        <div
            style="
                font-size:12px;
                color:#666;
                margin-bottom:10px;
            "
        >
            ${escapeHtml(
                driveCourse.name
            )}
        </div>

        ${rowsHtml}

        <div
            style="
                margin-top:12px;
            "
        >
            ${
                ready.length > 0
                    ? `
                        <button
                            id="uhs-upload-all"
                            type="button"
                            style="
                                padding:10px 18px;
                                border:none;
                                border-radius:5px;
                                background:#5d93c2;
                                color:white;
                                font-weight:bold;
                                cursor:pointer;
                            "
                        >
                            UPLOAD ALL (${ready.length})
                        </button>
                    `
                    : `
                        <span
                            style="
                                color:#29813b;
                                font-weight:bold;
                            "
                        >
                            Nothing waiting to upload ✓
                        </span>
                    `
            }
        </div>

        <div
            id="uhs-upload-all-result"
            style="
                margin-top:10px;
                font-size:13px;
            "
        ></div>
    `;


    document
        .getElementById(
            'uhs-update-body'
        )
        .appendChild(
            panel
        );


    if (ready.length > 0) {

        document
            .getElementById(
                'uhs-upload-all'
            )
            .addEventListener(
                'click',
                function () {

                    uploadAllDocuments(
                        ready,
                        courseId
                    );
                }
            );
    }
}


/************************************************************
 * INSPECT ONE DOCUMENT TYPE
 ************************************************************/

function inspectDocumentForUpload(
    definition,
    folders
) {

    const folder =
        folders[
            definition.folder
        ];


    const files =
        folder &&
        Array.isArray(
            folder.files
        )
            ? folder.files
            : [];


    const portalInfo =
        getPortalDocumentInfo(
            definition.label
        );


    if (!portalInfo) {

        return {
            definition,
            status:
                'portal-row-not-found'
        };
    }


    if (
        portalInfo.alreadyUploaded
    ) {

        return {
            definition,
            portalInfo,
            status:
                'already-uploaded'
        };
    }


    if (files.length === 0) {

        return {
            definition,
            portalInfo,
            status:
                'no-file'
        };
    }


    if (files.length > 1) {

        return {
            definition,
            portalInfo,
            status:
                'multiple-files'
        };
    }


    return {
        definition,
        portalInfo,
        file:
            files[0],
        status:
            'ready'
    };
}


/************************************************************
 * READ A DOCUMENT ROW FROM THE PORTAL
 ************************************************************/

function getPortalDocumentInfo(label) {

    const rows =
        Array.from(
            document.querySelectorAll(
                'table tbody tr'
            )
        );


    const normalizedLabel =
        normalizeCourseText(
            label
        );


    const row =
        rows.find(row => {

            const firstCell =
                row.querySelector('td');

            if (!firstCell) {
                return false;
            }

            return (
                normalizeCourseText(
                    firstCell.innerText
                ) === normalizedLabel
            );
        });


    if (!row) {
        return null;
    }


    const onclickElements =
        Array.from(
            row.querySelectorAll(
                '[onclick]'
            )
        );


    const uploadElement =
        onclickElements.find(
            element =>
                /uploadfile\s*\(/i.test(
                    element.getAttribute(
                        'onclick'
                    ) || ''
                )
        );


    if (uploadElement) {

        const onclick =
            uploadElement.getAttribute(
                'onclick'
            ) || '';


        const match =
            onclick.match(
                /uploadfile\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]/
            );


        if (match) {

            return {
                alreadyUploaded:
                    false,
                documentId:
                    match[1],
                docInsId:
                    match[2],
                row
            };
        }
    }


    /*
     * No uploadfile button generally means
     * there is already a file in that slot.
     */
    return {
        alreadyUploaded:
            true,
        row
    };
}
    /************************************************************
 * UPLOAD ALL READY DOCUMENTS
 ************************************************************/

async function uploadAllDocuments(
    readyItems,
    courseId
) {

    const button =
        document.getElementById(
            'uhs-upload-all'
        );

    const result =
        document.getElementById(
            'uhs-upload-all-result'
        );


    if (
        !button ||
        !result
    ) {
        return;
    }


    if (
        !Array.isArray(readyItems) ||
        readyItems.length === 0
    ) {

        result.innerHTML =
            '<span class="uhs-working">' +
            'Nothing waiting to upload.' +
            '</span>';

        return;
    }


    const confirmed =
        window.confirm(

            'UPLOAD ALL COURSE DOCUMENTS\n\n' +

            readyItems.length +
            ' document(s) are ready.\n\n' +

            readyItems
                .map(
                    item =>
                        item.definition.folder +
                        ': ' +
                        item.file.name
                )
                .join('\n') +

            '\n\nUpload all of these to portal course ' +
            courseId +
            '?'
        );


    if (!confirmed) {
        return;
    }


    button.disabled =
        true;


    let uploaded = 0;
    let failed = 0;


    for (
        let i = 0;
        i < readyItems.length;
        i++
    ) {

        const item =
            readyItems[i];


        const statusElement =
            document.getElementById(
                'uhs-doc-status-' +
                item.definition.folder
            );


        button.textContent =
            'Uploading ' +
            (i + 1) +
            ' of ' +
            readyItems.length +
            '...';


        if (statusElement) {

            statusElement.textContent =
                'Uploading...';

            statusElement.style.color =
                '#b26a00';
        }


        try {

            await uploadOneCourseDocument(
                item,
                courseId
            );


            uploaded++;


            if (statusElement) {

                statusElement.textContent =
                    'Uploaded ✓';

                statusElement.style.color =
                    '#29813b';
            }


        } catch (error) {

            failed++;


            console.error(
                'UPLOAD ALL failed for',
                item.definition.folder,
                error
            );


            if (statusElement) {

                statusElement.textContent =
                    'Failed: ' +
                    error.message;

                statusElement.style.color =
                    '#b3261e';
            }
        }
    }


    if (failed === 0) {

        result.innerHTML =
            '<span class="uhs-working">' +
            '✓ All ' +
            uploaded +
            ' document(s) uploaded successfully.' +
            '<br>Refresh the course page to see the updated portal document list.' +
            '</span>';


        button.textContent =
            'UPLOAD COMPLETE ✓';

        button.disabled =
            true;


    } else {

        result.innerHTML =
            '<span class="uhs-error">' +
            uploaded +
            ' uploaded, ' +
            failed +
            ' failed. Check the red document rows before retrying.' +
            '</span>';


        button.textContent =
            'RETRY FAILED';

        button.disabled =
            false;
    }
}


/************************************************************
 * UPLOAD ONE COURSE DOCUMENT
 ************************************************************/

async function uploadOneCourseDocument(
    item,
    courseId
) {

    if (
        !item ||
        !item.file ||
        !item.portalInfo
    ) {

        throw new Error(
            'Missing upload information.'
        );
    }


    const documentId =
        item.portalInfo.documentId;


    const docInsId =
        item.portalInfo.docInsId;


    if (
        !documentId ||
        !docInsId
    ) {

        throw new Error(
            'Portal document ID could not be determined.'
        );
    }


    /********************************************************
     * GET FILE FROM DRIVE
     ********************************************************/

    const driveData =
        await getDriveFile(
            item.file.id
        );


    const file =
        driveDataToFile(
            driveData
        );


    console.log(
        'Uploading document:',
        item.definition.folder,
        {
            courseId,
            documentId,
            docInsId,
            fileName:
                file.name
        }
    );


    /********************************************************
     * BUILD PORTAL FORM DATA
     ********************************************************/

    const form =
        new FormData();


    form.append(
        'file',
        file,
        file.name
    );


    form.append(
        'program_id',
        '1'
    );


    form.append(
        'course_id',
        String(courseId)
    );


    form.append(
        'doc_ins_id',
        String(docInsId)
    );


    form.append(
        'document_id',
        String(documentId)
    );


    /********************************************************
     * CSRF
     ********************************************************/

    const csrf =
        document
            .querySelector(
                'meta[name="csrf-token"]'
            )
            ?.getAttribute(
                'content'
            ) || '';


    const headers = {
        'X-Requested-With':
            'XMLHttpRequest'
    };


    if (csrf) {

        headers[
            'X-CSRF-TOKEN'
        ] = csrf;
    }


    /********************************************************
     * POST TO UHS PORTAL
     ********************************************************/

    const response =
        await fetch(

            '/file_upload/save',

            {
                method:
                    'POST',

                credentials:
                    'same-origin',

                headers:
                    headers,

                body:
                    form
            }
        );


    const responseText =
        await response.text();


    console.log(
        'Portal upload response:',
        item.definition.folder,
        response.status,
        responseText
    );


    if (!response.ok) {

        throw new Error(
            'HTTP ' +
            response.status
        );
    }


    if (
        /page expired/i.test(
            responseText
        )
    ) {

        throw new Error(
            'Portal session expired.'
        );
    }


    /*
     * Some portal endpoints return HTTP 200 even when
     * application-level errors occur, so reject obvious
     * failure text if it appears.
     */
    if (
        /error|failed|invalid/i.test(
            responseText
        ) &&
        !/success/i.test(
            responseText
        )
    ) {

        throw new Error(
            'Portal did not confirm the upload.'
        );
    }


    return true;
}
    /************************************************************
 * PHOTO MATCHING PANEL
 ************************************************************/

function addPhotoMatchControl(courses) {

    const courseId =
        getCurrentPortalCourseId();

    if (!courseId) {
        return;
    }


    const driveCourse =
        findDriveCourseForCurrentPage(
            courses
        );


    if (!driveCourse) {
        return;
    }


    const folders =
        driveCourse.folders || {};


    const photoFolder =
        folders.PHOTOS;


    const photoFiles =
        photoFolder &&
        Array.isArray(
            photoFolder.files
        )
            ? photoFolder.files
            : [];


    const students =
        getPortalStudentsForPhotoMatch();


    const existing =
        document.getElementById(
            'uhs-photo-match-panel'
        );

    if (existing) {
        existing.remove();
    }


    const matched = [];
    const missing = [];


    students.forEach(student => {

        const studentSrn =
            normalizeSRN(
                student.srn
            );


        const photo =
            photoFiles.find(file => {

                return (
                    normalizePhotoFilename(
                        file.name
                    ) === studentSrn
                );
            });


        if (photo) {

            matched.push({
                student,
                photo
            });

        } else {

            missing.push(
                student
            );
        }
    });


    /*
     * Find photos whose filename does not match
     * any student currently in the portal.
     */
    const unmatchedPhotos =
        photoFiles.filter(file => {

            const photoSrn =
                normalizePhotoFilename(
                    file.name
                );


            return !students.some(
                student =>
                    normalizeSRN(
                        student.srn
                    ) === photoSrn
            );
        });


    const panel =
        document.createElement(
            'div'
        );


    panel.id =
        'uhs-photo-match-panel';


    panel.style.marginTop =
        '15px';

    panel.style.padding =
        '14px';

    panel.style.border =
        '1px solid #9ec5e5';

    panel.style.background =
        '#f7fbff';

    panel.style.borderRadius =
        '6px';


    let studentRows = '';


    students.forEach(student => {

        const studentSrn =
            normalizeSRN(
                student.srn
            );


        const photo =
            photoFiles.find(file =>

                normalizePhotoFilename(
                    file.name
                ) === studentSrn
            );


        studentRows += `

            <div
                style="
                    display:flex;
                    justify-content:space-between;
                    gap:15px;
                    padding:7px 0;
                    border-bottom:1px solid #dbe6ef;
                    font-size:13px;
                "
            >

                <div>

                    <b>
                        ${escapeHtml(
                            student.srn
                        )}
                    </b>

                    ${
                        student.name
                            ? ' — ' +
                              escapeHtml(
                                  student.name
                              )
                            : ''
                    }

                </div>


                <div
                    style="
                        color:${
                            photo
                                ? '#29813b'
                                : '#b26a00'
                        };
                        text-align:right;
                    "
                >

                    ${
                        photo
                            ? 'Matched ✓'
                            : 'Photo missing'
                    }

                </div>

            </div>
        `;
    });


    let unmatchedHtml = '';


    if (
        unmatchedPhotos.length > 0
    ) {

        unmatchedHtml = `

            <div
                style="
                    margin-top:12px;
                    padding:10px;
                    background:#fff3e6;
                    border:1px solid #e2bd91;
                    border-radius:5px;
                    font-size:12px;
                "
            >

                <b>
                    Unmatched photo filename(s)
                </b>

                <br><br>

                ${unmatchedPhotos
                    .map(
                        file =>
                            escapeHtml(
                                file.name
                            )
                    )
                    .join('<br>')}

                <br><br>

                Rename these files using the student's SRN.

            </div>
        `;
    }


    panel.innerHTML = `

        <div
            style="
                font-weight:bold;
                font-size:15px;
                margin-bottom:4px;
            "
        >
            Student Photos
        </div>


        <div
            style="
                font-size:12px;
                color:#666;
                margin-bottom:10px;
            "
        >
            Matches students already imported into the portal
            with photos in the PHOTOS folder using SRN filenames.
        </div>


        <div
            style="
                font-size:13px;
                margin-bottom:10px;
            "
        >

            <b>${students.length}</b>
            student(s)

            &nbsp; • &nbsp;

            <span
                style="
                    color:#29813b;
                "
            >
                <b>${matched.length}</b>
                matched
            </span>

            &nbsp; • &nbsp;

            <span
                style="
                    color:#b26a00;
                "
            >
                <b>${missing.length}</b>
                missing
            </span>

        </div>


        ${
            students.length
                ? studentRows
                : `
                    <div
                        style="
                            color:#b26a00;
                            font-size:13px;
                        "
                    >
                        No students with SRNs were found in this
                        portal course. Import Students first.
                    </div>
                `
        }


        ${unmatchedHtml}

${
    matched.length > 0
        ? `
            <div style="margin-top:14px;">

                <button
                    id="uhs-upload-all-photos"
                    type="button"
                    style="
                        padding:10px 18px;
                        border:none;
                        border-radius:5px;
                        background:#5d93c2;
                        color:white;
                        font-weight:bold;
                        cursor:pointer;
                    "
                >
                    UPLOAD ALL PHOTOS (${matched.length})
                </button>

                <div
                    id="uhs-photo-upload-result"
                    style="
                        margin-top:10px;
                        font-size:13px;
                    "
                ></div>

            </div>
        `
        : ''
}

`;


    document
        .getElementById(
            'uhs-update-body'
        )
        .appendChild(
            panel
        );
    if (matched.length > 0) {

    const uploadButton =
        document.getElementById(
            'uhs-upload-all-photos'
        );

    if (uploadButton) {

        uploadButton.addEventListener(
            'click',
            function () {

                uploadAllStudentPhotos(
                    matched,
                    courseId
                );
            }
        );
    }
}
}


/************************************************************
 * READ PORTAL STUDENTS + RECORD NUMBERS
 ************************************************************/

function getPortalStudentsForPhotoMatch() {

    const tables =
        Array.from(
            document.querySelectorAll(
                'table'
            )
        );


    let studentTable = null;

    let srnIndex = -1;
    let firstNameIndex = -1;
    let lastNameIndex = -1;


    for (
        const table
        of tables
    ) {

        const headers =
            Array.from(
                table.querySelectorAll(
                    'thead th'
                )
            );


        if (!headers.length) {
            continue;
        }


        const labels =
            headers.map(
                header =>
                    normalizeCourseText(
                        header.innerText
                    )
            );


        const foundSrnIndex =
            labels.findIndex(
                label =>
                    label.includes(
                        'record number'
                    ) ||
                    label === 'srn'
            );


        if (
            foundSrnIndex >= 0
        ) {

            studentTable =
                table;

            srnIndex =
                foundSrnIndex;


            firstNameIndex =
                labels.findIndex(
                    label =>
                        label.includes(
                            'first name'
                        )
                );


            lastNameIndex =
                labels.findIndex(
                    label =>
                        label.includes(
                            'last name'
                        )
                );


            break;
        }
    }


    if (
        !studentTable ||
        srnIndex < 0
    ) {

        console.warn(
            'Student table with Record number column not found.'
        );

        return [];
    }


    const rows =
        Array.from(
            studentTable.querySelectorAll(
                'tbody tr'
            )
        );


    const students = [];


    rows.forEach(row => {

        const cells =
            Array.from(
                row.querySelectorAll(
                    'td'
                )
            );


        if (
            cells.length <= srnIndex
        ) {
            return;
        }


        const srn =
            cells[
                srnIndex
            ].innerText.trim();


        /*
         * Ignore students who do not yet have an SRN.
         */
        if (
            !srn ||
            srn === '-'
        ) {
            return;
        }


        const firstName =
            firstNameIndex >= 0 &&
            cells[firstNameIndex]
                ? cells[
                    firstNameIndex
                  ].innerText.trim()
                : '';


        const lastName =
            lastNameIndex >= 0 &&
            cells[lastNameIndex]
                ? cells[
                    lastNameIndex
                  ].innerText.trim()
                : '';


        students.push({

            srn,

            name:
                (
                    firstName +
                    ' ' +
                    lastName
                ).trim(),

            row
        });
    });


    return students;
}


/************************************************************
 * NORMALIZE AN SRN
 ************************************************************/

function normalizeSRN(value) {

    let text =
        String(
            value || ''
        )
            .toUpperCase()
            .trim()
            .replace(
                /[^A-Z0-9]/g,
                ''
            );


    /*
     * Also accept filenames like:
     * 10738.jpg
     *
     * and convert them to:
     * SRN10738
     */
    if (
        /^\d+$/.test(
            text
        )
    ) {

        text =
            'SRN' + text;
    }


    return text;
}


/************************************************************
 * TURN PHOTO FILENAME INTO SRN
 ************************************************************/

function normalizePhotoFilename(filename) {

    const filenameWithoutExtension =
        String(
            filename || ''
        )
            .replace(
                /\.[^.]+$/,
                ''
            );


    return normalizeSRN(
        filenameWithoutExtension
    );
}
    /************************************************************
 * UPLOAD ALL MATCHED STUDENT PHOTOS
 ************************************************************/

async function uploadAllStudentPhotos(
    matched,
    courseId
) {

    const button =
        document.getElementById(
            'uhs-upload-all-photos'
        );

    const result =
        document.getElementById(
            'uhs-photo-upload-result'
        );


    if (
        !button ||
        !result ||
        !Array.isArray(matched) ||
        matched.length === 0
    ) {
        return;
    }


    const confirmed =
        window.confirm(

            'UPLOAD STUDENT PHOTOS\n\n' +

            matched.length +
            ' matched photo(s) will be uploaded.\n\n' +

            matched
                .map(
                    item =>
                        item.student.srn +
                        ' — ' +
                        item.student.name
                )
                .join('\n') +

            '\n\nContinue?'
        );


    if (!confirmed) {
        return;
    }


    button.disabled = true;


    let uploaded = 0;
    let failed = 0;


    for (
        let i = 0;
        i < matched.length;
        i++
    ) {

        const item =
            matched[i];


        button.textContent =
            'Uploading ' +
            (i + 1) +
            ' of ' +
            matched.length +
            '...';


        try {

            await uploadOneStudentPhoto(
                item,
                courseId
            );


            uploaded++;


            console.log(
                'Photo uploaded:',
                item.student.srn,
                item.student.name
            );


        } catch (error) {

            failed++;


            console.error(
                'Photo upload failed:',
                item.student.srn,
                item.student.name,
                error
            );
        }
    }


    if (failed === 0) {

        button.textContent =
            'PHOTOS UPLOADED ✓';

        button.disabled =
            true;


        result.innerHTML =
            '<span class="uhs-working">' +
            '✓ All ' +
            uploaded +
            ' photo(s) uploaded successfully.' +
            '<br>Refresh the course page to see the profile photos.' +
            '</span>';

    } else {

        button.textContent =
            'RETRY PHOTOS';

        button.disabled =
            false;


        result.innerHTML =
            '<span class="uhs-error">' +
            uploaded +
            ' uploaded, ' +
            failed +
            ' failed. Check the browser console for details.' +
            '</span>';
    }
}


/************************************************************
 * UPLOAD ONE STUDENT PHOTO
 ************************************************************/

async function uploadOneStudentPhoto(
    item,
    courseId
) {

    if (
        !item ||
        !item.student ||
        !item.photo
    ) {

        throw new Error(
            'Missing student/photo information.'
        );
    }


    /********************************************************
     * FIND STUDENT EDIT PAGE
     ********************************************************/

    const editUrl =
        getStudentEditUrlFromRow(
            item.student.row
        );


    if (!editUrl) {

        throw new Error(
            'Could not find the portal edit link for ' +
            item.student.srn
        );
    }


    console.log(
        'Student edit page:',
        item.student.srn,
        editUrl
    );


    /********************************************************
     * GET CURRENT STUDENT INFORMATION
     *
     * We reuse the existing portal values so uploading a
     * photo does NOT blank out address/email/etc.
     ********************************************************/

    const studentData =
        await getStudentUpdateData(
            editUrl
        );


    if (!studentData.student_id) {

        throw new Error(
            'Could not determine student_id.'
        );
    }


    /********************************************************
     * GET PHOTO FROM SHARED DRIVE
     ********************************************************/

    const driveData =
        await getDriveFile(
            item.photo.id
        );


    if (!driveData.base64) {

        throw new Error(
            'Drive returned no photo data.'
        );
    }


    const mimeType =
        driveData.mimeType ||
        'image/jpeg';


    const imageBlob =
        'data:' +
        mimeType +
        ';base64,' +
        driveData.base64;


    /********************************************************
     * BUILD PORTAL UPDATE
     ********************************************************/

    const form =
        new FormData();


    Object.keys(
        studentData
    ).forEach(key => {

        if (
            studentData[key] !==
            undefined
        ) {

            form.append(
                key,
                studentData[key]
            );
        }
    });


    /*
     * Confirmed from the portal's real photo upload request.
     */

    form.set(
        'student_id',
        studentData.student_id
    );

    form.set(
        'method',
        'update'
    );

    form.set(
        'exist_student',
        'no'
    );

    form.set(
        'flagUpload',
        '1'
    );

    form.set(
        'program',
        String(courseId)
    );

    form.set(
        'category',
        studentData.category || '1'
    );

    form.set(
        'data',
        'student'
    );

    form.set(
        'comming_from',
        'course'
    );

    /*
     * The portal uses record_no when updating a student.
     */

    form.set(
        'record_no',
        item.student.srn
    );


    /*
     * THIS IS THE PHOTO.
     */

    form.set(
        'image_blob',
        imageBlob
    );


    /********************************************************
     * CSRF
     ********************************************************/

    const csrf =
        document
            .querySelector(
                'meta[name="csrf-token"]'
            )
            ?.getAttribute(
                'content'
            ) || '';


    const headers = {
        'X-Requested-With':
            'XMLHttpRequest'
    };


    if (csrf) {

        headers[
            'X-CSRF-TOKEN'
        ] = csrf;
    }


    /********************************************************
     * SEND UPDATE
     ********************************************************/

    const response =
        await fetch(
            '/ajax/save',
            {
                method:
                    'POST',

                credentials:
                    'same-origin',

                headers:
                    headers,

                body:
                    form
            }
        );


    const text =
        await response.text();


    console.log(
        'Photo portal response:',
        item.student.srn,
        response.status,
        text
    );


    if (!response.ok) {

        throw new Error(
            'Portal returned HTTP ' +
            response.status
        );
    }


    let responseData;


    try {

        responseData =
            JSON.parse(
                text
            );

    } catch {

        responseData =
            null;
    }


    if (
        responseData &&
        (
            responseData.status === false ||
            responseData.success === false ||
            responseData.error
        )
    ) {

        throw new Error(
            responseData.message ||
            responseData.error ||
            'Portal rejected photo update.'
        );
    }


    return true;
}


/************************************************************
 * FIND STUDENT EDIT URL FROM COURSE TABLE ROW
 ************************************************************/

function getStudentEditUrlFromRow(row) {

    if (!row) {
        return '';
    }


    /*
     * Most likely case:
     * an anchor in the profile/student row.
     */

    const link =
        row.querySelector(
            'a[href*="/student/edit/"]'
        );


    if (link) {

        return new URL(
            link.getAttribute('href'),
            window.location.origin
        ).href;
    }


    /*
     * Fallback for portal elements that navigate using
     * onclick instead of a regular link.
     */

    const clickElements =
        Array.from(
            row.querySelectorAll(
                '[onclick]'
            )
        );


    for (
        const element
        of clickElements
    ) {

        const onclick =
            element.getAttribute(
                'onclick'
            ) || '';


        const match =
            onclick.match(
                /\/student\/edit\/(\d+)/i
            );


        if (match) {

            return (
                window.location.origin +
                '/student/edit/' +
                match[1] +
                '?from=course&course_id=' +
                getCurrentPortalCourseId()
            );
        }
    }


    return '';
}


/************************************************************
 * READ EXISTING STUDENT FORM VALUES FROM EDIT PAGE
 ************************************************************/

async function getStudentUpdateData(
    editUrl
) {

    const response =
        await fetch(
            editUrl,
            {
                method:
                    'GET',

                credentials:
                    'same-origin'
            }
        );


    if (!response.ok) {

        throw new Error(
            'Could not open student edit page. HTTP ' +
            response.status
        );
    }


    const html =
        await response.text();


    const parser =
        new DOMParser();


    const doc =
        parser.parseFromString(
            html,
            'text/html'
        );


    /*
     * Student ID can come from the URL even if the page
     * does not expose it as a normal form field.
     */

    const urlMatch =
        editUrl.match(
            /\/student\/edit\/(\d+)/
        );


    const data = {};


    if (urlMatch) {

        data.student_id =
            urlMatch[1];
    }


    /*
     * Copy named fields from the portal's edit form.
     */

    const fields =
        Array.from(
            doc.querySelectorAll(
                'input[name], select[name], textarea[name]'
            )
        );


    fields.forEach(field => {

        const name =
            field.getAttribute(
                'name'
            );


        if (!name) {
            return;
        }


        /*
         * Don't copy the page's old photo value.
         * We'll replace image_blob ourselves.
         */

        if (
            name === 'image_blob'
        ) {
            return;
        }


        if (
            field.type === 'checkbox' ||
            field.type === 'radio'
        ) {

            if (!field.checked) {
                return;
            }
        }


        data[name] =
            field.value || '';
    });


    return data;
}
    function getDriveFileAsBase64(fileId) {
    return getDriveFile(fileId);
}
})();

