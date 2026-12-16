import fs from 'node:fs/promises';
import { ReleaseError } from '../model.js';
const MAINTENANCE_BRANCH = /\d+\.x\.x/;
const MINOR_MAINTENANCE_BRANCH = /\d+\.\d+\.x/;
const VERSION_BUMP_OPTIONS = ['default-minor', 'default-patch'];
const DEFAULT_TAG_FORMAT = 'v${version}';
export class ReleaseProcessor {
    releaseCalculator;
    changelogGenerator;
    gitClient;
    constructor(releaseCalculator, changelogGenerator, gitClient) {
        this.releaseCalculator = releaseCalculator;
        this.changelogGenerator = changelogGenerator;
        this.gitClient = gitClient;
    }
    async process(options) {
        this.validateInputs(options);
        const currentBranch = await this.gitClient.getCurrentBranch();
        if (options.version) {
            return this.explicitVersion(options, currentBranch);
        }
        let result = await this.releaseCalculator.run(options, currentBranch);
        let notesTmpFile = options.notesTmpFile;
        let notes = undefined;
        if (result) {
            notes = result.notes;
            if (!result.notes) {
                throw new ReleaseError('No release notes found in the next release. This is unexpected');
            }
        }
        else {
            if (!options.versionBump) {
                throw new ReleaseError('Unable to generate new version, please check PR commits\' messages (or aggregated message if used sqush commits)');
            }
            const commitType = options.versionBump === 'default-minor' ? 'feat' : 'fix';
            await this.gitClient.commit(commitType);
            try {
                result = await this.releaseCalculator.run(options, currentBranch);
                if (!result) {
                    throw new ReleaseError('Unable to generate new version even with "version-bump", could be present that doesn\'t respect feat: prefix');
                }
            }
            finally {
                await this.gitClient.revert();
            }
        }
        if (notes) {
            if (options.changelogFile) {
                await this.changelogGenerator.generate(options.changelogFile, notes, options.changelogTitle);
            }
            await fs.writeFile(notesTmpFile, notes, 'utf8');
        }
        else {
            notesTmpFile = '';
        }
        const branch = result.branch;
        let channel = branch.channel;
        if (!channel || channel.trim() === '') {
            const maintenance = branch.range
                || MINOR_MAINTENANCE_BRANCH.test(branch.name) || MAINTENANCE_BRANCH.test(branch.name);
            channel = branch.prerelease || maintenance ? branch.name : 'latest';
        }
        const version = result.version;
        const toGitTag = this.gitTagFormatter(version, result.gitTag);
        const tags = [version];
        if (options.floatingTags) {
            this.addFloatingVersions(tags, version, branch);
        }
        const gitTags = tags.map(toGitTag);
        if (options.floatingTags) {
            if ((branch.channel || branch.channel === undefined) && channel !== branch.name) {
                gitTags.push(channel);
            }
            if (branch.channel || (branch.channel === undefined && channel === 'latest')) {
                tags.push(channel);
            }
        }
        return {
            channel,
            gitTags,
            notesTmpFile,
            prerelease: Boolean(branch.prerelease),
            tags,
            version
        };
    }
    validateInputs(options) {
        if (options.versionBump && !VERSION_BUMP_OPTIONS.includes(options.versionBump)) {
            throw new ReleaseError(`Invalid version-bump option: ${options.versionBump}. Valid options are: ${VERSION_BUMP_OPTIONS.join(', ')}`);
        }
        if (options.releaseBranches) {
            let branches;
            try {
                branches = JSON.parse(options.releaseBranches);
            }
            catch (cause) {
                throw new ReleaseError(`Failed to parse releaseBranches: ${options.releaseBranches}`, { cause });
            }
            if (!Array.isArray(branches)) {
                branches = [branches];
            }
            for (const spec of branches) {
                if (typeof spec === 'string') {
                    if (spec.trim() === '') {
                        throw new ReleaseError('Release branch can not be empty string');
                    }
                }
                else if (typeof spec === 'object') {
                    const name = spec['name'];
                    if (name === undefined) {
                        throw new ReleaseError('Release branch name is required: ' + JSON.stringify(spec));
                    }
                    if (typeof name !== 'string') {
                        throw new ReleaseError('Release branch name must be string: ' + JSON.stringify(spec));
                    }
                    if (name.trim() === '') {
                        throw new ReleaseError('Release branch name must not be empty: ' + JSON.stringify(spec));
                    }
                }
                else {
                    throw new ReleaseError('Unsupported release branch type ' + typeof spec);
                }
            }
            options.branches = branches;
        }
        if (options.releasePlugins) {
            let plugins;
            try {
                plugins = JSON.parse(options.releasePlugins);
            }
            catch (cause) {
                throw new ReleaseError(`Failed to parse releasePlugins: ${options.releasePlugins}`, { cause });
            }
            options.plugins = plugins;
        }
    }
    explicitVersion(options, currentBranch) {
        let channel = options.releaseChannel;
        if (channel === false) {
            channel = currentBranch;
        }
        else if (!channel) {
            channel = 'latest';
        }
        const version = options.version.replace(/^v(?=\d)/, '');
        const tagFormat = options.tagFormat || DEFAULT_TAG_FORMAT;
        const toGitTag = (v) => tagFormat.replace('${version}', v);
        const tags = [version];
        if (options.floatingTags) {
            let tag = version;
            for (let lastDotIndex; (lastDotIndex = tag.lastIndexOf('.')) !== -1;) {
                tag = tag.slice(0, lastDotIndex);
                tags.push(tag);
            }
        }
        const gitTags = tags.map(toGitTag);
        if (options.floatingTags && options.releaseChannel !== false) {
            tags.push(channel);
            if (channel !== currentBranch) {
                gitTags.push(channel);
            }
        }
        return {
            channel,
            gitTags,
            notesTmpFile: '',
            prerelease: false,
            tags,
            version
        };
    }
    gitTagFormatter(version, gitTag) {
        const index = gitTag.indexOf(version);
        if (index === -1) {
            throw new ReleaseError(`Git tag "${gitTag}" does not contain version "${version}". This is unexpected`);
        }
        const prefix = gitTag.slice(0, index);
        const suffix = gitTag.slice(index + version.length);
        return (v) => prefix + v + suffix;
    }
    addFloatingVersions(tags, version, branch) {
        if (!branch.prerelease) {
            const minor = version.slice(0, version.lastIndexOf('.'));
            tags.push(minor);
            const range = branch.range || branch.name;
            const minorMaintenance = MINOR_MAINTENANCE_BRANCH.test(range);
            if (!minorMaintenance) {
                const major = minor.slice(0, minor.lastIndexOf('.'));
                tags.push(major);
            }
        }
    }
}
