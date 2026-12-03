package com.pausebeforeyoupost.app

internal fun canSubmitReport(
    categoriesLoaded: Boolean,
    loadingCategories: Boolean,
    submitting: Boolean,
    hasSelectedCategory: Boolean,
    descriptionLength: Int,
): Boolean {
    return categoriesLoaded &&
        !loadingCategories &&
        !submitting &&
        hasSelectedCategory &&
        descriptionLength >= 20
}
