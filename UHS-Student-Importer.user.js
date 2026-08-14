// ==UserScript==
// @name         UHS Instructor Portal - CSV Student Importer
// @namespace    uhs-instructor-portal
// @version      1.1
// @description  Import students from a Google Forms/Sheets CSV into a UHS course
// @match        https://uhsinstructorportal.ca/course/view/*
// @match        https://www.uhsinstructorportal.ca/course/view/*
// @updateURL    https://raw.githubusercontent.com/cstewart-beep/uhs-instructor-tools/main/UHS-Student-Importer.user.js
// @downloadURL  https://raw.githubusercontent.com/cstewart-beep/uhs-instructor-tools/main/UHS-Student-Importer.user.js
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    /*
     * CSV COLUMNS WE ACCEPT
     *
     * First Name
     * Last Name
     * Email
     * Phone
     * Address
     * City
     * Postal Code
     *
     * Province is automatically British Columbia.
     *
     * Birth date and birth city are NOT required in the CSV.
     */

    const FIELD_ALIASES = {
        firstname: [
            'firstname',
            'first name',
            'first_name',
            'given name'
        ],

        lastname: [
            'lastname',
            'last name',
            'last_name',
            'surname'
        ],

        email: [
            'email',
            'email address',
            'e-mail'
        ],

        phone: [
            'phone',
            'phone number',
            'telephone',
            'mobile',
            'cell'
        ],

        address: [
            'address',
            'street address',
            'mailing address'
        ],

        city: [
            'city',
            'town'
        ],

        postal_code: [
            'postal code',
            'postal_code',
            'postcode',
            'zip',
            'zip code'
        ]
    };


    /************************************************************
     * CREATE IMPORT BUTTON
     ************************************************************/

    function addImportButton() {

        if (document.getElementById('uhs-csv-import-button')) {
            return;
        }

        const button = document.createElement('button');

        button.id = 'uhs-csv-import-button';
        button.type = 'button';
        button.textContent = 'Import Students CSV';

        button.style.position = 'fixed';
        button.style.right = '25px';
        button.style.bottom = '25px';
        button.style.zIndex = '99999';

        button.style.background = '#4f86b5';
        button.style.color = 'white';
        button.style.border = 'none';
        button.style.borderRadius = '6px';

        button.style.padding = '12px 18px';
        button.style.fontSize = '15px';
        button.style.fontWeight = 'bold';

        button.style.cursor = 'pointer';
        button.style.boxShadow = '0 2px 8px rgba(0,0,0,.25)';

        button.addEventListener('click', chooseCSV);

        document.body.appendChild(button);
    }


    /************************************************************
     * CHOOSE CSV
     ************************************************************/

    function chooseCSV() {

        const input = document.createElement('input');

        input.type = 'file';
        input.accept = '.csv,text/csv';

        input.addEventListener('change', function () {

            const file = input.files && input.files[0];

            if (!file) {
                return;
            }

            const reader = new FileReader();

            reader.onload = function (event) {

                try {

                    const csvText = event.target.result;

                    const rows = parseCSV(csvText);

                    if (!rows.length) {
                        alert('The CSV appears to be empty.');
                        return;
                    }

                    const students = convertRowsToStudents(rows);

                    if (!students.length) {
                        alert(
                            'No student records were found.\n\n' +
                            'Make sure the CSV contains column headings such as First Name, Last Name, Email, Phone, Address, City and Postal Code.'
                        );

                        return;
                    }

                    showPreview(students);

                } catch (error) {

                    console.error(error);

                    alert(
                        'There was a problem reading the CSV.\n\n' +
                        error.message
                    );
                }
            };

            reader.readAsText(file);
        });

        input.click();
    }


    /************************************************************
     * CSV PARSER
     ************************************************************/

    function parseCSV(text) {

        const rows = [];

        let row = [];
        let value = '';
        let insideQuotes = false;

        for (let i = 0; i < text.length; i++) {

            const character = text[i];

            if (character === '"') {

                if (insideQuotes && text[i + 1] === '"') {

                    value += '"';
                    i++;

                } else {

                    insideQuotes = !insideQuotes;
                }

            } else if (character === ',' && !insideQuotes) {

                row.push(value);
                value = '';

            } else if (
                (character === '\n' || character === '\r') &&
                !insideQuotes
            ) {

                if (
                    character === '\r' &&
                    text[i + 1] === '\n'
                ) {
                    i++;
                }

                row.push(value);

                if (
                    row.some(cell => String(cell).trim() !== '')
                ) {
                    rows.push(row);
                }

                row = [];
                value = '';

            } else {

                value += character;
            }
        }

        row.push(value);

        if (
            row.some(cell => String(cell).trim() !== '')
        ) {
            rows.push(row);
        }

        return rows;
    }


    /************************************************************
     * NORMALIZE COLUMN NAMES
     ************************************************************/

    function normalize(value) {

        return String(value || '')
            .replace(/^\uFEFF/, '')
            .trim()
            .toLowerCase()
            .replace(/\s+/g, ' ');
    }


    function findColumn(headers, aliases) {

        for (let i = 0; i < headers.length; i++) {

            const heading = normalize(headers[i]);

            if (
                aliases.some(alias => heading === normalize(alias))
            ) {
                return i;
            }
        }

        return -1;
    }


    /************************************************************
     * TURN CSV INTO STUDENT OBJECTS
     ************************************************************/

    function convertRowsToStudents(rows) {

        const headers = rows[0];

        const columnMap = {};

        Object.keys(FIELD_ALIASES).forEach(field => {

            columnMap[field] = findColumn(
                headers,
                FIELD_ALIASES[field]
            );
        });


        if (
            columnMap.firstname === -1 ||
            columnMap.lastname === -1
        ) {

            throw new Error(
                'I could not find the First Name and Last Name columns.'
            );
        }


        const students = [];

        for (let r = 1; r < rows.length; r++) {

            const row = rows[r];

            const student = {};

            Object.keys(columnMap).forEach(field => {

                const column = columnMap[field];

                student[field] =
                    column >= 0
                        ? String(row[column] || '').trim()
                        : '';
            });


            if (
                !student.firstname &&
                !student.lastname
            ) {
                continue;
            }


            students.push(student);
        }

        return students;
    }


    /************************************************************
     * PREVIEW
     ************************************************************/

    function showPreview(students) {

        let message =
            'READY TO IMPORT\n\n' +
            students.length +
            ' student(s) found.\n\n';


        students.slice(0, 10).forEach((student, index) => {

            message +=
                (index + 1) +
                '. ' +
                student.firstname +
                ' ' +
                student.lastname +
                '\n';
        });


        if (students.length > 10) {

            message +=
                '\n...plus ' +
                (students.length - 10) +
                ' more.';
        }


        message +=
            '\n\nProvince will automatically be British Columbia.' +
            '\nBirth date and birth city will be filled with portal-safe placeholder values.' +
            '\n\nContinue?';


        if (!confirm(message)) {
            return;
        }


        importStudents(students);
    }


    /************************************************************
     * COURSE NUMBER
     ************************************************************/

    function getCourseProgramID() {

        const match =
            window.location.pathname.match(
                /\/course\/view\/(\d+)/
            );

        if (!match) {

            throw new Error(
                'I could not determine the current course number from the page address.'
            );
        }

        return match[1];
    }


    /************************************************************
     * IMPORT
     ************************************************************/

    async function importStudents(students) {

        const program = getCourseProgramID();

        const button =
            document.getElementById(
                'uhs-csv-import-button'
            );

        button.disabled = true;

        const originalText = button.textContent;

        const results = [];

        for (
            let i = 0;
            i < students.length;
            i++
        ) {

            const student = students[i];

            button.textContent =
                'Importing ' +
                (i + 1) +
                ' of ' +
                students.length +
                '...';


            try {

                const result =
                    await saveStudent(
                        student,
                        program
                    );

                results.push({
                    student,
                    success: true,
                    result
                });

            } catch (error) {

                console.error(
                    'Student import failed:',
                    student,
                    error
                );

                results.push({
                    student,
                    success: false,
                    error
                });
            }


            /*
             * Small delay so we don't hammer
             * the portal with requests.
             */

            await wait(350);
        }


        button.disabled = false;
        button.textContent = originalText;

        showResults(results);
    }


    /************************************************************
     * SAVE ONE STUDENT
     ************************************************************/
async function getCurrentInstructorId(program) {

    const response =
        await fetch(
            '/student/create/' +
            encodeURIComponent(program) +
            '?from=course',
            {
                method: 'GET',
                credentials: 'same-origin'
            }
        );


    if (!response.ok) {

        throw new Error(
            'Could not determine instructor ID. HTTP ' +
            response.status
        );
    }


    const html =
        await response.text();


    const doc =
        new DOMParser()
            .parseFromString(
                html,
                'text/html'
            );


    const instructorField =
        doc.querySelector(
            '[name="instructor"]'
        );


    if (
        !instructorField ||
        !instructorField.value
    ) {

        throw new Error(
            'The portal did not provide an instructor ID.'
        );
    }


    console.log(
        'Current instructor ID:',
        instructorField.value
    );


    return instructorField.value;
}
    async function saveStudent(student, program) {

        const form = new FormData();

        /*
         * These field names are based on the POST request
         * generated by the UHS portal's normal Add Student form.
         */

        form.append('student_id', '');

        form.append('method', '');

        form.append(
            'exist_student',
            'no'
        );

        const instructorId =
    await getCurrentInstructorId(
        program
    );

form.append(
    'instructor',
    instructorId
);

        form.append(
            'flagUpload',
            ''
        );

        form.append(
            'program',
            program
        );

        /*
         * TCP category
         */

        form.append(
            'category',
            '1'
        );


        form.append(
            'firstname',
            student.firstname
        );

        form.append(
            'lastname',
            student.lastname
        );

        form.append(
            'email',
            student.email || ''
        );

        form.append(
            'phone',
            student.phone || ''
        );

        form.append(
            'address',
            student.address || ''
        );

        form.append(
            'city',
            student.city || ''
        );


        /*
         * British Columbia
         *
         * Portal province/state ID:
         * 2 = British Columbia
         */

        form.append(
            'state_id',
            '2'
        );

        form.append(
            'province',
            'British Columbia'
        );


        form.append(
            'postal_code',
            student.postal_code || ''
        );


        /*
         * The portal still sends these legacy fields,
         * even though UHS no longer collects them.
         *
         * We provide harmless placeholders so the
         * existing backend continues accepting the record.
         */

        form.append(
            'birth_date',
            formatTodayForPortal()
        );

        form.append(
            'birth_city',
            '-'
        );


        form.append(
            'expiry',
            ''
        );

        form.append(
            'data',
            'student'
        );

        form.append(
            'comming_from',
            'course'
        );

        form.append(
            'fname',
            ''
        );

        form.append(
            'lname',
            ''
        );

        form.append(
            'recordno',
            ''
        );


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


const response = await fetch(
    '/ajax/save',
    {
        method: 'POST',
        body: form,
        credentials: 'same-origin',
        headers: headers
    }
);


        if (!response.ok) {

            throw new Error(
                'Portal returned HTTP ' +
                response.status
            );
        }


        const text =
            await response.text();


        let result;

        try {

            result =
                JSON.parse(text);

        } catch {

            result = text;
        }


        console.log(
            'UHS response:',
            student.firstname,
            student.lastname,
            result
        );


        /*
         * If the server returns JSON containing
         * an obvious error, treat it as failure.
         */

        if (
            result &&
            typeof result === 'object'
        ) {

            if (
                result.success === false ||
                result.status === false ||
                result.error
            ) {

                throw new Error(
                    result.message ||
                    result.error ||
                    'Portal rejected the student.'
                );
            }
        }


        return result;
    }


    /************************************************************
     * LEGACY BIRTH DATE PLACEHOLDER
     ************************************************************/

    function formatTodayForPortal() {

        const now = new Date();

        const month =
            String(
                now.getMonth() + 1
            ).padStart(2, '0');

        const day =
            String(
                now.getDate()
            ).padStart(2, '0');

        const year =
            now.getFullYear();

        return (
            month +
            '/' +
            day +
            '/' +
            year
        );
    }


    /************************************************************
     * RESULTS
     ************************************************************/

    function showResults(results) {

        const successful =
            results.filter(
                result => result.success
            );

        const failed =
            results.filter(
                result => !result.success
            );


        let message =
            'IMPORT COMPLETE\n\n' +
            'Successful: ' +
            successful.length +
            '\n' +
            'Failed: ' +
            failed.length;


        if (failed.length) {

            message +=
                '\n\nFAILED STUDENTS:\n';

            failed.forEach(result => {

                message +=
                    '\n' +
                    result.student.firstname +
                    ' ' +
                    result.student.lastname;
            });


            console.table(
                failed.map(result => ({
                    FirstName:
                        result.student.firstname,

                    LastName:
                        result.student.lastname,

                    Error:
                        result.error
                            ? result.error.message
                            : 'Unknown error'
                }))
            );
        }


        alert(message);


        /*
         * Refresh after successful import so the
         * course's student list updates.
         */

        if (successful.length) {

            setTimeout(
                () => window.location.reload(),
                1000
            );
        }
    }


    function wait(milliseconds) {

        return new Promise(
            resolve =>
                setTimeout(
                    resolve,
                    milliseconds
                )
        );
    }


    /************************************************************
     * START
     ************************************************************/

    if (
        document.readyState === 'loading'
    ) {

        document.addEventListener(
            'DOMContentLoaded',
            addImportButton
        );

    } else {

        addImportButton();
    }

})();
