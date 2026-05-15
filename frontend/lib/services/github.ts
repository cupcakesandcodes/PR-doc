import { Octokit } from "octokit";
import jwt from "jsonwebtoken";

async function getAppOctokit(installationId: number) {
  const appId = process.env.GITHUB_APP_ID;
  const privateKey = process.env.GITHUB_APP_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!appId || !privateKey) {
    throw new Error("GITHUB_APP_ID or GITHUB_APP_PRIVATE_KEY is missing");
  }

  // 1. Generate JWT
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iat: now - 60,
    exp: now + (10 * 60),
    iss: appId,
  };
  const token = jwt.sign(payload, privateKey, { algorithm: 'RS256' });

  // 2. Get Installation Octokit
  const appOctokit = new Octokit({ auth: token });
  const { data } = await appOctokit.rest.apps.createInstallationAccessToken({
    installation_id: installationId,
  });

  return new Octokit({ auth: data.token });
}

export async function getPrDiff(installationId: number, repoFullName: string, prNumber: number) {
  const octokit = await getAppOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");

  // Fetch the diff
  const { data: diff } = await octokit.rest.pulls.get({
    owner,
    repo,
    pull_number: prNumber,
    mediaType: { format: "diff" },
  });

  // Fetch the list of changed files
  const { data: files } = await octokit.rest.pulls.listFiles({
    owner,
    repo,
    pull_number: prNumber,
  });

  return {
    changedFiles: files.map(f => f.filename),
    combinedDiff: diff as unknown as string,
  };
}

export async function getPrdocConfig(installationId: number, repoFullName: string) {
  const octokit = await getAppOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");

  try {
    const { data } = await octokit.rest.repos.getContent({
      owner,
      repo,
      path: ".prdoc.yml",
    });

    if ("content" in data) {
      return Buffer.from(data.content, "base64").toString();
    }
  } catch (error) {
    console.log(".prdoc.yml not found");
  }
  return null;
}

export async function getDocFileContent(installationId: number, repoFullName: string, filePath: string) {
  const octokit = await getAppOctokit(installationId);
  const [owner, repo] = repoFullName.split("/");

  const { data } = await octokit.rest.repos.getContent({
    owner,
    repo,
    path: filePath,
  });

  if ("content" in data && "sha" in data) {
    return {
      content: Buffer.from(data.content, "base64").toString(),
      sha: data.sha,
    };
  }
  throw new Error(`Could not fetch content for ${filePath}`);
}

export async function createDocsPr({
  installationId,
  docsRepoFullName,
  filePath,
  updatedContent,
  fileSha,
  codePrNumber,
  codePrUrl,
  branchName,
}: {
  installationId: number;
  docsRepoFullName: string;
  filePath: string;
  updatedContent: string;
  fileSha: string;
  codePrNumber: number;
  codePrUrl: string;
  branchName: string;
}) {
  const octokit = await getAppOctokit(installationId);
  const [owner, repo] = docsRepoFullName.split("/");

  // 1. Get base branch SHA (usually main)
  const { data: repoData } = await octokit.rest.repos.get({ owner, repo });
  const baseBranch = repoData.default_branch;
  const { data: refData } = await octokit.rest.git.getRef({ owner, repo, ref: `heads/${baseBranch}` });
  const baseSha = refData.object.sha;

  // 2. Create new branch
  await octokit.rest.git.createRef({
    owner,
    repo,
    ref: `refs/heads/${branchName}`,
    sha: baseSha,
  });

  // 3. Update file
  await octokit.rest.repos.createOrUpdateFileContents({
    owner,
    repo,
    path: filePath,
    message: `docs: update ${filePath} based on PR #${codePrNumber}`,
    content: Buffer.from(updatedContent).toString("base64"),
    sha: fileSha,
    branch: branchName,
  });

  // 4. Create Pull Request
  const { data: pr } = await octokit.rest.pulls.create({
    owner,
    repo,
    title: `📝 Documentation Update for PR #${codePrNumber}`,
    head: branchName,
    base: baseBranch,
    body: `This PR updates \`${filePath}\` to reflect changes made in PR #${codePrNumber}.\n\nOriginal PR: ${codePrUrl}`,
  });

  return pr.html_url;
}
