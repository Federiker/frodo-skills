// The site's text in this language, one file per area: the file's name is the first part of each key.
@@if about
import about from "./about.json";
@@end
@@if blog
import blog from "./blog.json";
@@end
import common from "./common.json";
@@if contact
import contact from "./contact.json";
@@end
import credits from "./credits.json";
@@if faq
import faq from "./faq.json";
@@end
@@if guide
import guide from "./guide.json";
@@end
import home from "./home.json";
import notFound from "./notFound.json";
import privacy from "./privacy.json";

export default {
@@if about
  about,
@@end
@@if blog
  blog,
@@end
  common,
@@if contact
  contact,
@@end
  credits,
@@if faq
  faq,
@@end
@@if guide
  guide,
@@end
  home,
  notFound,
  privacy,
};
