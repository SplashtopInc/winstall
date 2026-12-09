// Terms of Use temporarily disabled: /terms returns 404.
// To restore: delete the placeholder exports at the bottom of this file,
// uncomment the original page below, and re-enable the footer link
// (components/Footer.js) and the sitemap entry (pages/sitemap-static.xml.js).
// Search for "Terms of Use temporarily disabled" to find every spot.

/*
import Link from "next/link";
import MetaTags from "../components/MetaTags";
import Footer from "../components/Footer";
import styles from "../styles/terms.module.scss";
import { getDocumentShellStaticProps } from "../utils/documentShellStaticProps";

const WINGET_PKGS_LICENSE = `MIT License

Copyright (c) Microsoft Corporation. All rights reserved.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

export default function Terms() {
  return (
    <div>
      <MetaTags title="Winstall Terms of Use | winstall" path="/terms" desc="Terms of Use for winstall.app: how the service works, where app data comes from, disclaimers, trademarks, open source notices, and how to report a listing." />
      <article className={styles.terms}>
        <section>
          <h2>Terms of Use</h2>
            <p>The rules for using winstall, what we can and can't promise about the apps listed here, and how to reach us about a listing.</p>

            <h3>1. About These Terms</h3>
            <p>winstall.app ("winstall", "we", "us") is a service operated by Splashtop Inc. By using winstall, you agree to these terms. If you don't agree, please don't use the site.</p>

            <h3>2. What winstall Is</h3>
            <p>winstall is a free search engine and directory for apps available through Windows Package Manager (winget). It helps you find apps, copy winget install commands, and build lists of apps to install together.</p>
            <p>winstall is not a software publisher. We don't develop, sell, or support the apps listed here, and listing an app doesn't mean we recommend or endorse it.</p>

            <h3>3. Third-Party Apps and Data</h3>
            <p>App information on winstall comes from winget-pkgs (<a href="https://github.com/microsoft/winget-pkgs" target="_blank" rel="noopener noreferrer">github.com/microsoft/winget-pkgs</a>), a public repository where anyone with a GitHub account can submit or update package manifests. We show this information as it appears there. We don't write or review the manifests, and many are contributed by community members rather than by the publishers.</p>
            <p>Every app listed on winstall belongs to its publisher. When you install an app, your use of it is governed by the publisher's own license and terms, not by these terms. Install commands and download links point to sources named in each app's manifest, which we don't control.</p>
            <p>winstall doesn't host or redistribute app installers. When you use Essentials, winstall creates an install script that downloads each app directly from the source in its manifest.</p>
            <p>Before installing any software, check that it comes from a source you trust.</p>

            <h3>4. Disclaimer</h3>
            <p>TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, WINSTALL AND ALL INFORMATION ON IT ARE PROVIDED "AS IS" AND "AS AVAILABLE", WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING WARRANTIES OF ACCURACY, COMPLETENESS, MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.</p>
            <p>In particular, we don't guarantee that app listings are correct or current, that download links work or point to the publisher's official files, or that any app is free of malware, defects, or security vulnerabilities. You install third-party software at your own risk.</p>

            <h3>5. Limitation of Liability</h3>
            <p>TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, SPLASHTOP INC. WILL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR FOR ANY LOSS OF DATA, PROFITS, OR BUSINESS, ARISING OUT OF OR RELATING TO YOUR USE OF WINSTALL, ITS CONTENT, OR THIRD-PARTY SOFTWARE FOUND OR INSTALLED THROUGH IT. TO THE FULLEST EXTENT PERMITTED BY APPLICABLE LAW, SPLASHTOP INC.'S TOTAL AGGREGATE LIABILITY ARISING OUT OF OR RELATING TO WINSTALL OR THESE TERMS WILL NOT EXCEED US$100. NOTHING IN THESE TERMS EXCLUDES OR LIMITS LIABILITY THAT CANNOT LAWFULLY BE EXCLUDED OR LIMITED.</p>
            <p>Some jurisdictions don't allow certain warranty exclusions or liability limits, so parts of sections 4 and 5 may not apply to you.</p>

            <h3>6. Accounts and App Packs</h3>
            <p>You can sign in with Google, GitHub, or Microsoft to create App Packs. You're responsible for the names, descriptions, and app lists you create or submit, and you represent that you have the rights needed to share them. You retain ownership of your content. If you make a pack public or share its link, you grant Splashtop Inc. a non-exclusive, worldwide, royalty-free license to host, store, reproduce, display, and distribute that content solely to operate and provide winstall, subject to applicable law. This license ends when the content is deleted, except as reasonably necessary for backups, legal compliance, or content previously shared by other users.</p>
            <p>We may remove or restrict packs or other content, or suspend accounts, when we reasonably believe they violate these terms, infringe rights, pose a security risk, or when necessary to comply with law. You can delete your account at any time from the profile menu, as described in our <Link href="/privacy">Privacy Policy</Link>.</p>

            <h3>7. Acceptable Use</h3>
            <p>Please don't:</p>
            <ul>
              <li>Use pack names, descriptions, or feedback to post spam, abuse, or illegal content, or anything that infringes someone else's rights.</li>
              <li>Scrape or send automated requests to winstall in a way that degrades the service for others.</li>
              <li>Try to break, bypass, or test the security of winstall without our permission.</li>
              <li>Use winstall to mislead people into installing harmful software.</li>
            </ul>

            <h3>8. Reporting a Listing</h3>
            <p>To request a correction to an app's details (such as its description, version, or links), you can submit a pull request to the underlying manifest in <a href="https://github.com/microsoft/winget-pkgs" target="_blank" rel="noopener noreferrer">winget-pkgs</a>. winstall generally reflects updates after they are merged, but we do not guarantee that any update will appear immediately or that a listing will be accurate or current.</p>
            <p>For reports of a listing that allegedly infringes a trademark or other right, or links to unsafe software, email <a href="mailto:winstall@splashtop.com">winstall@splashtop.com</a> with:</p>
            <ul>
              <li>The winstall page URL of the listing</li>
              <li>What the problem is, and the rights or work concerned</li>
              <li>Your contact details, and how we can confirm you're the publisher or rights holder (or authorized to act for them)</li>
              <li>A statement that the information in your report is accurate</li>
            </ul>
            <p>We may review reports and, as appropriate, disable links, restrict or remove a listing or user-created content, request additional information, restore content, or refer you to the upstream winget-pkgs repository. We may decline to act on reports that lack sufficient detail or verification, except where applicable law requires otherwise. We do not guarantee the accuracy of third-party listings or that submitting a report will result in removal.</p>
            <p><strong>Copyright Infringement Notices.</strong> If you believe material available on winstall infringes your copyright, send a written notice to <a href="mailto:winstall@splashtop.com">winstall@splashtop.com</a> identifying (1) the copyrighted work, (2) the allegedly infringing material and its winstall URL, (3) your contact information, (4) a good-faith statement that the use is not authorized by the rights holder, its agent, or law, (5) a statement under penalty of perjury that the notice is accurate and that you are authorized to act for the rights holder, and (6) your physical or electronic signature. We will process qualifying notices and counter-notices in accordance with applicable copyright law. A copyright counter-notice should identify the removed material and prior location, include the required statement under penalty of perjury, your contact details, consent to the relevant court jurisdiction and acceptance of service, and your signature.</p>
            <p><strong>Reports of Illegal User Content.</strong> If you report allegedly illegal public App Pack content, please identify the specific URL and explain why you believe it is unlawful. Where applicable law requires a notice-and-action or appeal process, we will provide and follow that process. Other listing corrections should generally be made through the upstream repository as described above.</p>

            <h3>9. Trademarks</h3>
            <p>Microsoft, Windows, and Windows Package Manager are trademarks of Microsoft Corporation. winstall is not affiliated with, sponsored by, or endorsed by Microsoft, Google, or GitHub.</p>
            <p>Splashtop and the Splashtop logo are trademarks of Splashtop Inc. All other app names, logos, and brands shown on winstall belong to their respective owners and are used only to identify their apps. Their use doesn't imply any affiliation with or endorsement by those owners.</p>

            <h3>10. Open Source Notices</h3>
            <p><strong>winstall source code.</strong> winstall is open source under the GNU General Public License v3.0. The source code is available at <a href="https://github.com/SplashtopInc/winstall" target="_blank" rel="noopener noreferrer">github.com/SplashtopInc/winstall</a>.</p>
            <p><strong>Package data.</strong> App listing data comes from <a href="https://github.com/microsoft/winget-pkgs" target="_blank" rel="noopener noreferrer">microsoft/winget-pkgs</a>, which is distributed under the following license:</p>
            <pre className={styles.licenseBlock}>{WINGET_PKGS_LICENSE}</pre>
            <p>Apps listed on winstall are not covered by this license. Each app is licensed by its own publisher.</p>

            <h3>11. Privacy, Changes and Contact</h3>
            <p>How we handle your data is described in our <Link href="/privacy">Privacy Policy</Link> (winstall.app/privacy).</p>
            <p>We may update these terms from time to time. We will post the updated terms and effective date on this page and provide any additional notice required by applicable law. Where permitted by applicable law, continued use of winstall after the effective date of updated terms constitutes acceptance of those terms.</p>
            <p>These terms are governed by the laws of the State of California, without regard to conflict-of-laws rules. Subject to applicable mandatory law, disputes arising out of or relating to these terms will be brought exclusively in the state or federal courts located in Santa Clara County, California.</p>
            <p>Questions about these terms or reports about listings? Email <a href="mailto:winstall@splashtop.com">winstall@splashtop.com</a>. Copyright notices should be sent to <a href="mailto:copyright@splashtop.com">copyright@splashtop.com</a>. For privacy questions, email <a href="mailto:privacy@splashtop.com">privacy@splashtop.com</a>.</p>
            <br/>
            <em>These terms are effective as of December 3, 2026.</em>
        </section>

      </article>
      <Footer/>
    </div>
  );
}

export async function getStaticProps() {
  return getDocumentShellStaticProps();
}
*/

// Placeholder default export: Pages Router requires a component in every page file.
export default function Terms() {
  return null;
}

export async function getStaticProps() {
  return { notFound: true };
}
