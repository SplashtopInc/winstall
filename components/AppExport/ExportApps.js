import { useState, useEffect, useMemo, useCallback } from "react";
import styles from "../../styles/exportApps.module.scss";
import generateWingetImport from "../../utils/generateWingetImport";
import getEffectiveConfig from "../../utils/getEffectiveConfig";
import { quoteWingetValue } from "../../utils/installOptions";
import { DEFAULT_INSTALL_FILTERS } from "../../utils/defaultInstallOptions";
import { getPinnedInstallVersion } from "../../utils/installVersion";
import { buildExportInstallCommand } from "../../utils/wingetCommand";
import GenericExport from "./GenericExport";
import InstallerExport from "./InstallerExport";
import AdvancedConfig from "./AdvancedConfig";
import { reportExportDownload } from "../../utils/trackExportDownload";
import { GTM_VALUE, trackInstallerBuild, trackPackInstall } from "../../utils/gtm";

const ExportApps = ({
    apps,
    title,
    subtitle,
    initialFilters,
    onDefaultFiltersChange,
    persistHint,
    packId,
    gtmPackId,
    onPackDownload,
    allowDefaultOptions = true,
}) => {
    const [ batScript, setBatScript ] = useState("");
    const [ psScript, setPsScript ] = useState("");
    const [ wingetScript, setWingetScript ] = useState("");
    const [ filters, setFilters ] = useState(() => ({
        ...DEFAULT_INSTALL_FILTERS,
        ...(initialFilters || {}),
    }));
    const [ wingetImportCommand, setWingetImportCommand ] = useState("");
    const [ active, setActive ] = useState(".installer");

    const handleExportDownload = useCallback(() => {
        reportExportDownload({
            packId,
            apps,
            onDone: onPackDownload,
        });
    }, [packId, apps, onPackDownload]);

    const reportGtmInstall = useCallback((installAction, installFormat) => {
        const id = gtmPackId || packId;
        trackPackInstall({
            installAction,
            installFormat,
            appCount: Array.isArray(apps) ? apps.length : 0,
            packId: typeof id === "string" ? id : "",
        });
    }, [gtmPackId, packId, apps]);

    const reportGtmInstallerBuild = useCallback(({ cached }) => {
        const id = gtmPackId || packId;
        trackInstallerBuild({
            installerCached: cached,
            appCount: Array.isArray(apps) ? apps.length : 0,
            packId: typeof id === "string" ? id : "",
        });
    }, [gtmPackId, packId, apps]);

    const resolvedInitialFilters = useMemo(
        () => ({
            ...DEFAULT_INSTALL_FILTERS,
            ...(initialFilters || {}),
        }),
        [initialFilters]
    );

    const tabs = useMemo(() => {
        return [
            {
                title: "Download installer",
                key: ".installer",
                element: <InstallerExport apps={apps} filters={filters} onExportDownload={handleExportDownload} onInstallTracked={reportGtmInstall} onBuildResolved={reportGtmInstallerBuild} />
            },
            {
                title: "Batch",
                key: ".bat",
                element: <GenericExport fileContent={batScript} fileExtension=".bat" installFormat={GTM_VALUE.installFormat.bat} onExportDownload={handleExportDownload} onInstallTracked={reportGtmInstall}/>
            },
            {
                title: "PowerShell",
                key: ".ps1",
                element: <GenericExport fileContent={psScript} fileExtension=".ps1" installFormat={GTM_VALUE.installFormat.ps1} onExportDownload={handleExportDownload} onInstallTracked={reportGtmInstall}/>
            },
            {
                title: "Winget Import",
                key: ".json",
                element: <GenericExport
                            fileContent={wingetScript}
                            displayedCommand={wingetImportCommand}
                            fileExtension=".json"
                            installFormat={GTM_VALUE.installFormat.json}
                            prioritiseDownload={true}
                            tip="To install your apps, press the button below. Then, open a terminal window in the same folder as the downloaded .json file, paste the command into the terminal window and hit enter."
                            onExportDownload={handleExportDownload}
                            onInstallTracked={reportGtmInstall}
                        />
            }
        ]
    }, [ batScript, psScript, wingetScript, wingetImportCommand, apps, filters, handleExportDownload, reportGtmInstall ])

    const handleScriptChange = useCallback(async () => {
        if (!apps) return;

        const buildFilterString = (f) => {
            if (!f) return "";
            let parts = [];

            // Silent/Interactive (Mutually Exclusive, Default Silent)
            if (f["--interactive"]) {
                parts.push("--interactive");
            } else {
                parts.push("--silent");
            }

            // Boolean flags
            if (f["--force"]) parts.push("--force");
            if (f["--ignore-unavailable"]) parts.push("--ignore-unavailable");

            // Value flags. Unsafe free-text values are omitted; quoting stays shared.
            const log = quoteWingetValue("--log", f["--log"], { path: true });
            const location = quoteWingetValue("--location", f["--location"], { path: true });
            const override = quoteWingetValue("--override", f["--override"]);
            if (log) parts.push(log);
            if (location) parts.push(location);
            if (f["--scope"]) parts.push(`--scope "${f["--scope"]}"`);
            if (override) parts.push(override);

            return parts.join(" ");
        }

        let installs = [];

        apps.map((app) => {
            const appFilters = buildFilterString(getEffectiveConfig(filters, app.installOptions));
            const pinnedVersion = getPinnedInstallVersion(app);

            installs.push(
                buildExportInstallCommand({
                    id: app._id,
                    pinnedVersion,
                    flags: appFilters,
                })
            );
            return app;
        });

        let newBatchScript = installs.join(" && ");
        let newPSScript = installs.join(" ; ");

        setBatScript(newBatchScript);
        setPsScript(newPSScript);
        setWingetScript(JSON.stringify(await generateWingetImport(apps), 2));
        setWingetImportCommand(`winget import --import-file "$fileName"`);
    }, [apps, filters]);

useEffect(() => {
    const restoreDefaultTab = async () => {
        const defaultExportTab = await localStorage.getItem("winstall-default-export-tab");

        if (defaultExportTab !== null) {
            setActive(defaultExportTab);
        }
    }

    restoreDefaultTab();
    handleScriptChange();
}, [handleScriptChange]);

const changeTab = async ( tabKey ) => {
    setActive(tabKey);
    await localStorage.setItem("winstall-default-export-tab", tabKey);
}

const refreshFilters = ( newConfig ) => {
    setFilters(newConfig);
}

return (
    <div className={styles.getScript} id="packScript">

        { title && (
            <div className={styles.scriptHeader}>
                <h3>{title}</h3>
            </div>
        )}

        { subtitle && <p>{subtitle}</p> }

        <ul className={styles.tabHeader} role="tablist">
            { tabs.map((tab) => {
                const isActive = tab.key === active;
                return (
                    <li key={tab.key} className={isActive ? styles.active : ""} role="presentation">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => changeTab(tab.key)}
                        >
                            {tab.title}
                        </button>
                    </li>
                );
            }) }
        </ul>

        {allowDefaultOptions && (
            <AdvancedConfig
                refreshConfig={refreshFilters}
                activeTab={active}
                onFiltersChange={onDefaultFiltersChange}
                initialFilters={resolvedInitialFilters}
                persistHint={persistHint}
            />
        )}

        { tabs.map((tab, index) => {
            return <section key={index} className={ tab.key === active ? styles.displaySection : styles.hideSection }>{ tab.element }</section>
        }) }

    </div>
    )
}

export default ExportApps;
