using Umbraco.Cms.Web.Common.PublishedModels;
using Umbraco.Community.CustomValidator.Extensions;
using Umbraco.Community.CustomValidator.Models;
using Umbraco.Community.CustomValidator.Validation;

namespace Umbraco.Community.CustomValidator.TestSite.Validators;

public class HeaderControlsValidator : BaseDocumentValidator<IHeaderControls>
{
    public override Task<IEnumerable<ValidationMessage>> ValidateAsync(IHeaderControls content)
    {
        var messages = new List<ValidationMessage>();

        // Error on Title with a co-badge on Subtitle (related property).
        if (!string.IsNullOrWhiteSpace(content.Title) && string.IsNullOrWhiteSpace(content.Subtitle))
        {
            messages.AddError<IHeaderControls>(
                "A subtitle is required when a title is set.",
                x => x.Title,
                relatedProperties: x => x.Subtitle);
        }

        return Task.FromResult<IEnumerable<ValidationMessage>>(messages);
    }
}