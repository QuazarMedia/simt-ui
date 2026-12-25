package app.simt.ui.components.forms

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_city_name
import app.simt.ui.resources.simt_ui_country_code_label
import app.simt.ui.resources.simt_ui_country_code_placeholder
import app.simt.ui.resources.simt_ui_enter_city_name
import app.simt.ui.theme.SimtSpacing
import org.jetbrains.compose.resources.stringResource

@Composable
public fun CityCountryFields(
    city: String,
    onCityChange: (String) -> Unit,
    countryCode: String,
    onCountryCodeChange: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier) {
        ClearableTextField(
            value = city,
            onValueChange = onCityChange,
            label = stringResource(Res.string.simt_ui_city_name),
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            placeholder = stringResource(Res.string.simt_ui_enter_city_name),
            maxLength = CITY_NAME_MAX_LENGTH,
        )

        Spacer(modifier = Modifier.height(SimtSpacing.x12))

        ClearableTextField(
            value = countryCode,
            onValueChange = { input -> onCountryCodeChange(input.uppercase()) },
            label = stringResource(Res.string.simt_ui_country_code_label),
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            placeholder = stringResource(Res.string.simt_ui_country_code_placeholder),
            maxLength = COUNTRY_CODE_LENGTH,
        )
    }
}

public const val CITY_NAME_MAX_LENGTH: Int = 30

public const val COUNTRY_CODE_LENGTH: Int = 2
