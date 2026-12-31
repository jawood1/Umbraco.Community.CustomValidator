import { UMB_DOCUMENT_WORKSPACE_CONTEXT } from "@umbraco-cms/backoffice/document";
import { UmbVariantId } from "@umbraco-cms/backoffice/variant";
import { umbExtensionsRegistry } from "@umbraco-cms/backoffice/extension-registry";
import { UMB_ENTITY_IS_NOT_TRASHED_CONDITION_ALIAS } from "@umbraco-cms/backoffice/recycle-bin";
import { UMB_WORKSPACE_CONDITION_ALIAS } from "@umbraco-cms/backoffice/workspace";

const NATIVE_ALIAS = "Umb.WorkspaceAction.Document.SaveAndPublish";

type NativeApiConstructor = new (...args: any[]) => {
    execute(): Promise<void>;
    getContext: (token: typeof UMB_DOCUMENT_WORKSPACE_CONTEXT) => Promise<any>;
};

/**
 * Since 17.6 the native Save & Publish sends one combined request, so publishing notification handlers
 * run before the save is committed and read stale data. This saves first, then runs the native action.
 * It must be a static manifest because the bundle loader does not call `onInit`.
 */
export const sequencedSaveAndPublishManifest = {
    type: "workspaceAction",
    kind: "default",
    alias: "CustomValidator.WorkspaceAction.Document.SaveAndPublish",
    name: "Save And Publish (sequenced) Document Workspace Action",
    overwrites: NATIVE_ALIAS,
    weight: 70,
    meta: {
        label: "#buttons_saveAndPublish",
        look: "primary",
        color: "positive",
    },
    conditions: [
        { alias: UMB_WORKSPACE_CONDITION_ALIAS, match: "Umb.Workspace.Document" },
        { alias: UMB_ENTITY_IS_NOT_TRASHED_CONDITION_ALIAS },
    ],
    api: async () => {
        const native = umbExtensionsRegistry.getByAlias<any>(NATIVE_ALIAS);
        if (!native || typeof native.api !== "function") {
            throw new Error("[CustomValidator] Native Save & Publish action not found.");
        }

        const module = await native.api();
        const NativeApi = (module.api ?? module.default) as NativeApiConstructor;

        class SequencedSaveAndPublishWorkspaceAction extends NativeApi {
            override async execute(): Promise<void> {
                const workspace = await this.getContext(UMB_DOCUMENT_WORKSPACE_CONTEXT);
                if (!workspace) throw new Error("The document workspace context is missing");

                // Avoids a second variant picker: save the pre-selected variants silently, then publish.
                // _determineVariantOptions is protected in Umbraco, hence the runtime access.
                const determine = workspace._determineVariantOptions?.bind(workspace);
                const { options, selected } = determine ? await determine() : { options: [], selected: [] };

                if (options.length > 1 && selected.length) {
                    const variantIds = selected.map((x: string) => UmbVariantId.FromString(x));
                    const saveData = await workspace.constructSaveData(variantIds);
                    await workspace.runMandatoryValidationForSaveData(saveData, variantIds);
                    await workspace.askServerToValidate(saveData, variantIds);
                    await workspace.performCreateOrUpdate(variantIds, saveData);
                } else {
                    await workspace.requestSave();
                }
                await super.execute();
            }
        }

        return { api: SequencedSaveAndPublishWorkspaceAction };
    },
};
