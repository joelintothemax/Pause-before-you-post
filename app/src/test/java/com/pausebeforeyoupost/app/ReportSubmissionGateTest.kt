package com.pausebeforeyoupost.app

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ReportSubmissionGateTest {
    @Test
    fun submissionStaysDisabledUntilCategoriesLoadSuccessfully() {
        assertFalse(canSubmitReport(false, false, false, true, 80))
        assertFalse(canSubmitReport(false, true, false, true, 80))
    }

    @Test
    fun submissionRequiresASelectedCategoryAndMinimumDescription() {
        assertFalse(canSubmitReport(true, false, false, false, 80))
        assertFalse(canSubmitReport(true, false, false, true, 19))
        assertTrue(canSubmitReport(true, false, false, true, 20))
    }

    @Test
    fun submissionIsDisabledWhileLoadingOrSubmitting() {
        assertFalse(canSubmitReport(true, true, false, true, 80))
        assertFalse(canSubmitReport(true, false, true, true, 80))
    }
}
