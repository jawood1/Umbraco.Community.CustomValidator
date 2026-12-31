using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Web.Common.PublishedModels;
using Umbraco.Community.CustomValidator.Enums;
using Umbraco.Community.CustomValidator.Models;
using Umbraco.Community.CustomValidator.Validation;

namespace Umbraco.Community.CustomValidator.TestSite.Validators;

public class ContentPageValidator() : BaseDocumentValidator<Content>
{
    public override Task<IEnumerable<ValidationMessage>> ValidateAsync(Content content)
    {
        var messages = new List<ValidationMessage>();

        // Error: blocks publishing.
        if (string.IsNullOrWhiteSpace(content.Title))
        {
            messages.Add(new ValidationMessage
            {
                Message = "Title cannot be empty.",
                Severity = ValidationSeverity.Error,
                PropertyAlias = "title"
            });
        }

        // Warning on a block list property.
        if (content.ContentRows is null || content.ContentRows.Count == 0)
        {
            messages.Add(new ValidationMessage
            {
                Message = "Add at least one content row.",
                Severity = ValidationSeverity.Warning,
                PropertyAlias = "contentRows"
            });
        }

        return Task.FromResult<IEnumerable<ValidationMessage>>(messages);
    }
}
